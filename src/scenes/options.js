import { W, H } from '../engine/canvas.js';
import { text, C, panel, backdrop } from '../ui/deco.js';
import { LANGS } from '../engine/i18n.js';
import { roundRect } from '../engine/assets.js';

const PIN = '1930';

/** Options + admin mode (PIN 1930). */
export class OptionsScene {
  enter() {
    this.sel = 0;
    this.pinMode = false;
    this.pin = '';
    this.msg = '';
    this.msgT = 0;
    this.game.beat.clearListeners();
    this._build();
  }
  _build() {
    const g = this.game, s = g.save.data, ad = g.admin;
    const items = [
      { id: 'lang', label: 'options.language', value: () => LANGS.find((l) => l.code === g.i18n.lang).label, adjust: (d) => { const i = LANGS.findIndex((l) => l.code === g.i18n.lang); const n = LANGS[(i + d + LANGS.length) % LANGS.length].code; g.setLang(n); } },
      { id: 'music', label: 'options.music', value: () => Math.round(s.options.music * 100) + '%', adjust: (d) => { s.options.music = clamp01(s.options.music + d * 0.1); g.audio.setMusicVolume(s.options.music); g.save.save(); } },
      { id: 'sfx', label: 'options.sfx', value: () => Math.round(s.options.sfx * 100) + '%', adjust: (d) => { s.options.sfx = clamp01(s.options.sfx + d * 0.1); g.audio.setSfxVolume(s.options.sfx); g.save.save(); } },
      { id: 'metro', label: 'options.metronome', value: () => g.i18n.t(s.options.metronome ? 'common.on' : 'common.off'), adjust: () => { s.options.metronome = !s.options.metronome; g.audio.metronome = s.options.metronome; g.save.save(); } },
      { id: 'postfx', label: 'options.postfx', value: () => g.i18n.t(s.options.postfx ? 'common.on' : 'common.off'), adjust: () => { s.options.postfx = !s.options.postfx; g.postfx.enabled = s.options.postfx; g.save.save(); } },
    ];
    if (!s.admin.unlocked) items.push({ id: 'pin', label: 'options.admin', value: () => (this.pinMode ? this.pin.replace(/./g, '*') + '_' : '----'), action: () => { this.pinMode = true; this.pin = ''; } });
    else {
      items.push({ id: 'hdr', label: 'admin.title', header: true });
      items.push({ id: 'unlockAll', label: 'admin.unlockAll', value: () => g.i18n.t(s.admin.unlockAll ? 'common.on' : 'common.off'), adjust: () => { s.admin.unlockAll = !s.admin.unlockAll; g.save.save(); } });
      items.push({ id: 'invincible', label: 'admin.invincible', value: () => g.i18n.t(ad.invincible ? 'common.on' : 'common.off'), adjust: () => { ad.invincible = !ad.invincible; s.admin.invincible = ad.invincible; g.save.save(); } });
      items.push({ id: 'frameStep', label: 'admin.frameStep', value: () => g.i18n.t(ad.frameStep ? 'common.on' : 'common.off'), adjust: () => { ad.frameStep = !ad.frameStep; if (!ad.frameStep) g.loop.paused = false; } });
      items.push({ id: 'debug', label: 'admin.debug', value: () => g.i18n.t(ad.debug ? 'common.on' : 'common.off'), adjust: () => { ad.debug = !ad.debug; } });
      items.push({ id: 'assets', label: 'admin.assetViewer', value: () => '>', action: () => g.scenes.go('assets', {}, { type: 'fade', dur: 0.4 }) });
      items.push({ id: 'lock', label: 'admin.lock', value: () => '', action: () => { s.admin.unlocked = false; s.admin.unlockAll = false; ad.invincible = false; ad.frameStep = false; ad.debug = false; g.save.save(); this._build(); this.sel = Math.min(this.sel, this.items.length - 1); } });
    }
    items.push({ id: 'reset', label: 'options.reset', value: () => '', action: () => { g.save.reset(); g.setLang(g.i18n.lang); this._flash(g.i18n.t('options.resetDone')); this._build(); } });
    items.push({ id: 'back', label: 'options.back', value: () => '', action: () => this._back() });
    this.items = items;
  }
  _flash(m) { this.msg = m; this.msgT = this.game.loop.t; }
  _back() { this.game.audio.playSfx('ui_back'); this.game.scenes.go('menu', { selected: 2 }, { type: 'fade', dur: 0.5 }); }
  update(dt, t) {
    const g = this.game, inp = g.input;
    if (g.scenes.busy) return;
    if (this.pinMode) {
      for (const ch of inp.typed) if (/\d/.test(ch) && this.pin.length < 4) this.pin += ch;
      if (inp.pressed('back')) { this.pinMode = false; this.pin = ''; }
      if (this.pin.length === 4) {
        if (this.pin === PIN) {
          g.save.data.admin.unlocked = true; g.save.save();
          this.pinMode = false; this._flash(g.i18n.t('admin.unlocked')); g.audio.playSfx('parry'); this._build(); this.sel = this.items.findIndex((i) => i.id === 'unlockAll');
        } else { this._flash(g.i18n.t('options.pinWrong')); g.audio.playSfx('hit'); this.pin = ''; }
      }
      return;
    }
    const n = this.items.length;
    const move = (d) => { do { this.sel = (this.sel + d + n) % n; } while (this.items[this.sel].header); g.audio.playSfx('ui_move'); };
    if (inp.pressed('down')) move(1);
    if (inp.pressed('up')) move(-1);
    const it = this.items[this.sel];
    if (inp.pressed('left') && it.adjust) { it.adjust(-1); g.audio.playSfx('ui_move'); }
    if (inp.pressed('right') && it.adjust) { it.adjust(1); g.audio.playSfx('ui_move'); }
    if (inp.pressed('confirm')) { if (it.action) { g.audio.playSfx('ui_confirm'); it.action(); } else if (it.adjust) { it.adjust(1); g.audio.playSfx('ui_move'); } }
    if (inp.pressed('back')) this._back();
  }
  render(ctx, t) {
    const g = this.game;
    backdrop(ctx, t);
    const admin = g.save.data.admin.unlocked;
    const ph = admin ? 900 : 700;
    panel(ctx, W / 2 - 520, H / 2 - ph / 2, 1040, ph);
    text(ctx, g.i18n.t('options.title'), W / 2, H / 2 - ph / 2 + 60, { size: 56, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 8 });
    const gap = admin ? 52 : 64;
    let y = H / 2 - ph / 2 + 140;
    this.items.forEach((it, i) => {
      const sel = i === this.sel;
      if (it.header) {
        text(ctx, g.i18n.t(it.label), W / 2, y, { size: 30, color: C.pink, align: 'center', font: g.i18n.displayFont });
        y += gap; return;
      }
      if (sel) { ctx.fillStyle = 'rgba(201,162,39,0.15)'; roundRect(ctx, W / 2 - 470, y - gap * 0.4, 940, gap * 0.8, 6); ctx.fill(); }
      text(ctx, g.i18n.t(it.label), W / 2 - 440, y, { size: 30, color: sel ? C.gold : C.cream, font: g.i18n.font });
      const val = it.value ? it.value() : '';
      if (val) text(ctx, (sel && it.adjust ? '◀ ' : '') + val + (sel && it.adjust ? ' ▶' : ''), W / 2 + 440, y, { size: 30, color: sel ? C.gold : C.cream, align: 'right', font: g.i18n.font });
      y += gap;
    });
    if (this.pinMode) text(ctx, g.i18n.t('options.pinPrompt') + ': ' + this.pin.replace(/./g, '*') + '_', W / 2, H / 2 + ph / 2 - 90, { size: 30, color: C.pink, align: 'center', font: g.i18n.font });
    if (this.msg && t - this.msgT < 2.5) text(ctx, this.msg, W / 2, H / 2 + ph / 2 - 50, { size: 26, color: C.gold, align: 'center', alpha: Math.min(1, 2.5 - (t - this.msgT)), font: g.i18n.font });
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, Math.round(v * 10) / 10)); }
