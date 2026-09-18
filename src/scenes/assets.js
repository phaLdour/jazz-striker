import { W, H } from '../engine/canvas.js';
import { text, C, backdrop } from '../ui/deco.js';
import { expectedAssetIds } from '../data/assetIds.js';
import { roundRect } from '../engine/assets.js';

const COLS = 8, ROWS = 4;
const CELL_W = 220, CELL_H = 200;

/** Admin asset viewer: every expected id + manifest ids, as loaded images or placeholders. */
export class AssetViewerScene {
  enter() {
    const g = this.game;
    const seen = new Set();
    this.entries = [];
    for (const e of expectedAssetIds()) { seen.add(e.id); this.entries.push(e); }
    for (const id of g.assets.ids()) if (!seen.has(id)) this.entries.push({ id, cat: 'manifest', w: 128, h: 128 });
    this.sel = 0;
    g.beat.clearListeners();
  }
  update(dt, t) {
    const g = this.game, inp = g.input;
    if (g.scenes.busy) return;
    const n = this.entries.length;
    if (inp.pressed('right')) this.sel = (this.sel + 1) % n;
    if (inp.pressed('left')) this.sel = (this.sel + n - 1) % n;
    if (inp.pressed('down')) this.sel = Math.min(n - 1, this.sel + COLS);
    if (inp.pressed('up')) this.sel = Math.max(0, this.sel - COLS);
    if (inp.pressed('back')) { g.audio.playSfx('ui_back'); g.scenes.go('options', {}, { type: 'fade', dur: 0.4 }); }
  }
  render(ctx, t) {
    const g = this.game, a = g.assets;
    backdrop(ctx, t, '#101010');
    const loaded = this.entries.filter((e) => a.has(e.id)).length;
    text(ctx, g.i18n.t('assets.title'), W / 2, 50, { size: 44, color: C.gold, align: 'center', font: g.i18n.displayFont });
    text(ctx, g.i18n.t('assets.hint', { n: this.entries.length, loaded, missing: this.entries.length - loaded }), W / 2, 100, { size: 22, color: C.cream, align: 'center', alpha: 0.7, font: g.i18n.font, weight: 'normal' });
    const perPage = COLS * ROWS;
    const page = Math.floor(this.sel / perPage);
    const x0 = (W - COLS * CELL_W) / 2, y0 = 140;
    for (let i = 0; i < perPage; i++) {
      const idx = page * perPage + i;
      const e = this.entries[idx];
      if (!e) break;
      const cx = x0 + (i % COLS) * CELL_W, cy = y0 + Math.floor(i / COLS) * CELL_H;
      const sel = idx === this.sel;
      ctx.fillStyle = sel ? 'rgba(201,162,39,0.25)' : 'rgba(255,255,255,0.04)';
      roundRect(ctx, cx + 6, cy + 6, CELL_W - 12, CELL_H - 12, 8); ctx.fill();
      if (sel) { ctx.strokeStyle = C.gold; ctx.lineWidth = 3; roundRect(ctx, cx + 6, cy + 6, CELL_W - 12, CELL_H - 12, 8); ctx.stroke(); }
      const info = a.get(e.id, e.w, e.h);
      const maxW = CELL_W - 40, maxH = CELL_H - 70;
      const s = Math.min(maxW / info.w, maxH / info.h, 1);
      ctx.drawImage(info.img, cx + CELL_W / 2 - info.w * s / 2, cy + 20 + (maxH - info.h * s) / 2, info.w * s, info.h * s);
      text(ctx, e.id, cx + CELL_W / 2, cy + CELL_H - 30, { size: 14, color: info.placeholder ? '#999' : C.cream, align: 'center', font: 'monospace', weight: 'normal' });
      ctx.fillStyle = info.placeholder ? C.burg : C.teal;
      ctx.beginPath(); ctx.arc(cx + CELL_W - 22, cy + 22, 6, 0, Math.PI * 2); ctx.fill();
    }
    const e = this.entries[this.sel];
    if (e) {
      const info = a.get(e.id, e.w, e.h);
      text(ctx, `${e.id}   [${e.cat}]   ${info.placeholder ? 'PLACEHOLDER' : `${info.w}x${info.h} pivot ${info.pivot.join(',')}${info.frames ? ' frames ' + info.frames.count : ''}`}`, W / 2, H - 80, { size: 24, color: C.gold, align: 'center', font: 'monospace' });
    }
    text(ctx, `${page + 1} / ${Math.ceil(this.entries.length / perPage)}`, W / 2, H - 40, { size: 20, color: C.cream, align: 'center', alpha: 0.5 });
  }
}
