import { createCanvas, W, H } from './engine/canvas.js';
import { Loop } from './engine/loop.js';
import { Input } from './engine/input.js';
import { Assets } from './engine/assets.js';
import { AudioSys } from './engine/audio.js';
import { BeatClock } from './engine/beat.js';
import { PostFX } from './engine/postfx.js';
import { SceneManager } from './engine/scene.js';
import { I18n } from './engine/i18n.js';
import { Save } from './engine/save.js';
import { RNG } from './engine/rng.js';

import { BootScene } from './scenes/boot.js';
import { TitleScene } from './scenes/title.js';
import { MenuScene } from './scenes/menu.js';
import { StoryScene } from './scenes/story.js';
import { MapScene } from './scenes/map.js';
import { IntroScene } from './scenes/intro.js';
import { FightScene } from './scenes/fight.js';
import { DeathScene } from './scenes/death.js';
import { ResultsScene } from './scenes/results.js';
import { OptionsScene } from './scenes/options.js';
import { CreditsScene } from './scenes/credits.js';
import { AssetViewerScene } from './scenes/assets.js';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

const { canvas, ctx, scene, sceneCtx } = createCanvas();
const save = new Save();
const initialLang = save.data.lang || (navigator.language || 'en').slice(0, 2);

const G = {
  W, H, canvas, ctx,
  save,
  assets: new Assets(base + 'assets/'),
  audio: new AudioSys(base + 'assets/audio/'),
  input: new Input(window),
  beat: new BeatClock(100),
  postfx: new PostFX('jazz-grain'),
  i18n: new I18n(initialLang),
  rng: new RNG('jazz-striker'),
  admin: { invincible: !!save.data.admin.invincible && save.data.admin.unlocked, frameStep: false, debug: false },
  setLang(code) { G.i18n.setLang(code); save.data.lang = code; save.save(); },
};
G.audio.setMusicVolume(save.data.options.music);
G.audio.setSfxVolume(save.data.options.sfx);
G.audio.metronome = save.data.options.metronome;
G.postfx.enabled = save.data.options.postfx;
G.input.onFirstGesture = () => G.audio.unlock();

const scenes = new SceneManager(G);
G.scenes = scenes;
scenes
  .register('boot', new BootScene())
  .register('title', new TitleScene())
  .register('menu', new MenuScene())
  .register('story', new StoryScene())
  .register('map', new MapScene())
  .register('intro', new IntroScene())
  .register('fight', new FightScene())
  .register('death', new DeathScene())
  .register('results', new ResultsScene())
  .register('options', new OptionsScene())
  .register('credits', new CreditsScene())
  .register('assets', new AssetViewerScene());

const loop = new Loop(
  (dt, t) => {
    scenes.update(dt, t);
    G.input.endFrame();
  },
  (t) => {
    sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
    scenes.render(sceneCtx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    G.postfx.apply(ctx, scene, t);
  },
);
G.loop = loop;

// Admin frame stepper: P pauses the loop, '.' advances one frame. Handled
// outside the loop because a paused loop never reads input.
window.addEventListener('keydown', (e) => {
  if (!G.admin.frameStep) return;
  if (e.code === 'KeyP') { loop.paused = !loop.paused; e.preventDefault(); }
  if (e.code === 'Period' && loop.paused) { loop.step(); e.preventDefault(); }
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'F1' && save.data.admin.unlocked) { G.admin.debug = !G.admin.debug; e.preventDefault(); }
});

scenes.set('boot');
loop.start();

// Expose for debugging / automated tests.
window.JAZZ = G;
