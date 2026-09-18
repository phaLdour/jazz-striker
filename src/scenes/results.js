import { W, H } from '../engine/canvas.js';
import { text, C, backdrop, spotlight } from '../ui/deco.js';
import { drawTicket, computeGrade } from '../ui/ticket.js';
import { Particles } from '../engine/particles.js';
import stagesData from '../data/stages.json';

const ORDER = stagesData.order;

/** Results: ticket stub with time, parries, on-beat %, HP -> grade S/A/B/C. */
export class ResultsScene {
  enter({ stats, mode = 'story', rushIndex = 0 } = {}) {
    const g = this.game;
    this.stats = stats; this.mode = mode; this.rushIndex = rushIndex;
    this.grade = computeGrade(stats);
    const prev = g.save.boss(stats.bossId).bestGrade;
    const rank = { C: 1, B: 2, A: 3, S: 4 };
    this.newBest = !prev || rank[this.grade.grade] > rank[prev];
    g.save.markCleared(stats.bossId, this.grade.grade, stats.time);
    this.t0 = g.loop.t;
    this.particles = new Particles('results');
    g.beat.clearListeners();
    g.beat.setBpm(112, this.t0);
    this.stamped = false;
  }
  update(dt, t) {
    const g = this.game;
    g.beat.update(t);
    const k = Math.min(1, (t - this.t0) / 1.2);
    if (k >= 1 && !this.stamped) { this.stamped = true; g.audio.playSfx('slam', { vol: 0.4 }); this.particles.emit('confetti', W / 2, H / 2, { count: 60, speedMin: 300, speedMax: 900, lifeMin: 1.5, lifeMax: 3 }); }
    this.particles.update(dt);
    if (g.scenes.busy || t - this.t0 < 1.5) return;
    if (g.input.pressed('confirm')) {
      g.audio.playSfx('ui_confirm');
      const bossId = this.stats.bossId;
      const idx = ORDER.indexOf(bossId);
      if (this.mode === 'rush') {
        if (idx < ORDER.length - 1) g.scenes.go('intro', { bossId: ORDER[idx + 1], mode: 'rush', rushIndex: idx + 1 });
        else g.scenes.go('credits', {}, { type: 'fade', dur: 0.8 });
      } else {
        const isLast = idx === ORDER.length - 1;
        const next = isLast
          ? { scene: 'story', params: { chapter: 'ending', next: { scene: 'credits', params: {}, transition: { type: 'fade', dur: 1 } } } }
          : { scene: 'map', params: { mode: 'story' } };
        g.scenes.go('story', { chapter: { boss: bossId, part: 'outro' }, next });
      }
    }
  }
  render(ctx, t) {
    const g = this.game;
    backdrop(ctx, t, '#151A1C');
    spotlight(ctx, W / 2, W / 2, H, t, { alpha: 0.25, width: 500 });
    const k = Math.min(1, (t - this.t0) / 1.2);
    text(ctx, g.i18n.t('results.encore'), W / 2, 110, { size: 80, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 10, alpha: k });
    drawTicket(ctx, g, this.stats, this.grade, t, k, this.newBest);
    this.particles.render(ctx);
    if (t - this.t0 > 1.5) text(ctx, g.i18n.t('results.continue'), W / 2, H - 70, { size: 26, color: C.cream, align: 'center', alpha: 0.6 + Math.sin(t * 5) * 0.3, font: g.i18n.font });
  }
}
