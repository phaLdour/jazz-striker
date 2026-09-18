import { W, H } from '../engine/canvas.js';
import { text, C, filmFrame } from '../ui/deco.js';
import { Dialogue } from '../ui/dialogue.js';
import story from '../data/story.json';

/**
 * Story cutscene: panel image in a film-reel frame + dialogue with portraits.
 * params: {chapter: 'intro' | 'ending' | {boss, part:'intro'|'outro'}, next:{scene, params, transition}}
 */
export class StoryScene {
  enter({ chapter = 'intro', next = { scene: 'map', params: {} } } = {}) {
    this.next = next;
    this.chapterKey = chapter;
    const ch = typeof chapter === 'string' ? story[chapter] : story.bosses[chapter.boss][chapter.part];
    this.panels = ch ? ch.panels : [];
    this.idx = 0;
    this.dialogue = new Dialogue(this.game);
    this.panelStart = this.game.loop.t;
    this._startPanel();
    this.game.beat.clearListeners();
    this.game.beat.setBpm(96, this.game.loop.t);
  }
  _startPanel() {
    const p = this.panels[this.idx];
    this.dialogue.start(p ? p.lines : []);
    this.panelStart = this.game.loop.t;
  }
  _finish() {
    const g = this.game;
    if (this.chapterKey === 'intro') { g.save.data.introSeen = true; g.save.save(); }
    if (this.chapterKey === 'ending') { g.save.data.endingSeen = true; g.save.save(); }
    g.scenes.go(this.next.scene, this.next.params || {}, this.next.transition || { type: 'iris', dur: 0.8 });
  }
  update(dt, t) {
    const g = this.game, inp = g.input;
    g.beat.update(t);
    this.dialogue.update(dt);
    if (g.scenes.busy) return;
    if (inp.pressed('skip')) { g.audio.playSfx('ui_confirm'); this._finish(); return; }
    if (inp.pressed('confirm')) {
      if (this.dialogue.advance()) {
        this.idx++;
        if (this.idx >= this.panels.length) { this._finish(); return; }
        this._startPanel();
      }
      g.audio.playSfx('ui_move');
    }
    if (inp.pressed('back')) { g.audio.playSfx('ui_back'); this._finish(); }
  }
  render(ctx, t) {
    const g = this.game;
    ctx.fillStyle = '#0B0908'; ctx.fillRect(0, 0, W, H);
    const p = this.panels[this.idx];
    if (!p) return;
    const pw = 1280, ph = 620, px = W / 2 - pw / 2, py = 90;
    filmFrame(ctx, px, py, pw, ph, t);
    // Ken Burns drift on the panel image
    const k = Math.min(1, (t - this.panelStart) / 12);
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    const s = 1.04 + k * 0.06;
    ctx.translate(px + pw / 2, py + ph / 2); ctx.scale(s, s); ctx.translate(-pw / 2 + (k - 0.5) * 20, -ph / 2);
    const img = g.assets.get(p.image, pw, ph);
    ctx.drawImage(img.img, 0, 0, pw, ph);
    ctx.restore();
    // sepia wash on placeholders so the cut-scenes read as "film"
    if (img.placeholder) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(230,200,150,0.35)'; ctx.fillRect(px, py, pw, ph); ctx.restore(); }
    text(ctx, `${this.idx + 1} / ${this.panels.length}`, W - 120, 60, { size: 22, color: C.cream, alpha: 0.5, align: 'center' });
    this.dialogue.render(ctx, t);
  }
}
