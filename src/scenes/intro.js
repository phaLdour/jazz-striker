import { W, H } from '../engine/canvas.js';
import { text, C, sunburst } from '../ui/deco.js';
import { BOSSES } from '../bosses/index.js';

/** Boss intro card: "READY? ... ON THE BEAT!" then into the fight. */
export class IntroScene {
  enter({ bossId = 'axeman', mode = 'story', rushIndex = 0 } = {}) {
    this.bossId = bossId; this.mode = mode; this.rushIndex = rushIndex;
    this.t0 = this.game.loop.t;
    this.stage = 0;
    const g = this.game;
    g.beat.clearListeners();
    g.beat.setBpm(BOSSES[bossId].bpm, this.t0);
    g.beat.onBeat((i) => g.audio.tick(i % 4 === 0));
    this.launched = false;
  }
  update(dt, t) {
    const g = this.game;
    g.beat.update(t);
    const e = t - this.t0;
    const beatLen = g.beat.beatLen;
    // READY? on beat 0..3, ON THE BEAT! on beat 4..7
    this.stage = e < beatLen * 4 ? 0 : 1;
    if (!this.launched && (e >= beatLen * 8 || g.input.pressed('confirm') && e > 0.5)) {
      this.launched = true;
      g.scenes.go('fight', { bossId: this.bossId, mode: this.mode, rushIndex: this.rushIndex }, { type: 'iris', dur: 0.7 });
    }
  }
  render(ctx, t) {
    const g = this.game;
    const e = t - this.t0;
    const beatLen = g.beat.beatLen;
    ctx.fillStyle = this.stage === 0 ? '#16130F' : C.burg;
    ctx.fillRect(0, 0, W, H);
    sunburst(ctx, W / 2, H / 2, 1400, t, { rays: 40, speed: 0.4, color: this.stage === 0 ? 'rgba(201,162,39,0.10)' : 'rgba(243,233,210,0.12)' });
    const ph = g.beat.phase(t);
    const pop = 1 + Math.pow(1 - ph, 4) * 0.12;
    const str = g.i18n.t(this.stage === 0 ? 'intro.ready' : 'intro.onTheBeat');
    const inK = Math.min(1, (e - (this.stage === 0 ? 0 : beatLen * 4)) / 0.25);
    const scale = pop * (0.6 + 0.4 * (1 - Math.pow(1 - inK, 3)));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(scale, scale);
    ctx.rotate(-0.04);
    text(ctx, str, 0, 0, { size: 170, color: this.stage === 0 ? C.gold : C.cream, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 20, shadow: 'rgba(0,0,0,0.5)', shadowDx: 10, shadowDy: 12 });
    ctx.restore();
    // beat dots
    const idx = Math.floor(e / beatLen) % 4;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === idx ? C.cream : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(W / 2 - 90 + i * 60, H / 2 + 170, i === idx ? 16 : 10, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, g.i18n.t('intro.vs') + '  ' + g.i18n.t(`boss.${this.bossId}.name`), W / 2, H - 120, { size: 40, color: C.cream, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 8 });
  }
}
