import { W, H } from '../engine/canvas.js';
import { text, wrap, panel, C } from './deco.js';

/**
 * Dialogue box with portrait + typewriter. Feed it a list of lines
 * [{who, expr, key}] — it resolves keys through i18n when displaying.
 */
export class Dialogue {
  constructor(game) {
    this.game = game;
    this.lines = [];
    this.idx = 0;
    this.chars = 0;
    this.speed = 42;    // chars / sec
    this.done = false;
    this._acc = 0;
    this._lastTick = 0;
  }
  start(lines) { this.lines = lines || []; this.idx = 0; this.chars = 0; this.done = this.lines.length === 0; this._acc = 0; }
  get line() { return this.lines[this.idx]; }
  get fullText() { return this.line ? this.game.i18n.t(this.line.key) : ''; }
  get lineDone() { return this.chars >= this.fullText.length; }

  /** Advance: complete the current line, or go to the next; returns true when all lines are done. */
  advance() {
    if (this.done) return true;
    if (!this.lineDone) { this.chars = this.fullText.length; return false; }
    this.idx++;
    this.chars = 0;
    if (this.idx >= this.lines.length) { this.done = true; return true; }
    return false;
  }
  update(dt) {
    if (this.done || this.lineDone) return;
    this._acc += dt * this.speed;
    while (this._acc >= 1 && !this.lineDone) {
      this._acc -= 1;
      this.chars++;
      if (this.chars % 3 === 0) this.game.audio.playSfx('type', { vol: 0.3 });
    }
  }
  render(ctx, t) {
    const line = this.line;
    if (!line) return;
    const { i18n, assets } = this.game;
    const who = line.who;
    const isNarr = who === 'narrator';
    const boxX = 220, boxW = W - 440, boxH = 220, boxY = H - boxH - 50;
    panel(ctx, boxX, boxY, boxW, boxH, { fill: 'rgba(22,19,15,0.92)' });
    let tx = boxX + 40;
    if (!isNarr) {
      // portrait on the left, striker faces right; bosses face left (mirrored)
      const pid = `por_${who}_${line.expr || 'neutral'}`;
      const px = boxX + 20, py = boxY + boxH - 20;
      const bob = Math.sin(t * 3) * 3;
      ctx.save();
      ctx.beginPath(); ctx.rect(boxX + 12, boxY - 140, 240, boxH + 128); ctx.clip();
      const real = assets.has(pid);
      if (real) {
        // portrait card: charcoal square with a gold frame, boss faces the text (mirrored)
        ctx.fillStyle = C.gold; ctx.fillRect(px - 4, py - 224 + bob, 228, 228);
        assets.draw(ctx, pid, px + 110, py + bob, { fit: [220, 220], pivot: [0.5, 1] });   // art faces the text
      } else assets.draw(ctx, pid, px + 110, py + bob, { w: 220, h: 300, pivot: [0.5, 1], flip: who !== 'striker' });
      ctx.restore();
      tx = boxX + 280;
      text(ctx, i18n.t('char.' + who), tx, boxY + 34, { size: 24, color: C.gold, font: i18n.displayFont, stroke: C.ink });
    }
    const maxW = boxX + boxW - tx - 40;
    const full = this.fullText;
    const shown = full.slice(0, this.chars);
    const size = 34;
    const lines = wrap(ctx, full, maxW, { size, font: i18n.font, weight: isNarr ? 'italic' : 'normal' });
    // typewriter: reveal across wrapped lines
    let remaining = shown.length;
    let y = boxY + (isNarr ? 60 : 84);
    for (const L of lines) {
      const seg = L.slice(0, Math.max(0, remaining));
      remaining -= L.length + 1;
      text(ctx, seg, tx, y, { size, color: C.cream, font: i18n.font, weight: isNarr ? 'italic' : 'normal', baseline: 'middle' });
      y += size * 1.25;
      if (remaining <= 0) break;
    }
    if (this.lineDone) {
      text(ctx, '▼', boxX + boxW - 40, boxY + boxH - 30, { size: 24, color: C.gold, align: 'center', alpha: 0.6 + Math.sin(t * 6) * 0.4 });
    }
    text(ctx, i18n.t('story.skipHint'), W - 230, H - 24, { size: 20, color: C.cream, alpha: 0.5, align: 'center', font: i18n.font });
  }
}
