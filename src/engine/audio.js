/**
 * WebAudio wrapper. Music is an HTMLAudio element (streams, loops) that is
 * kept in sync with the beat clock; SFX are decoded buffers. Missing audio
 * files are tolerated: playback is silent but the beat clock keeps running.
 * When no music track exists a soft synthesized metronome marks the beat so
 * the rhythm mechanics are still audible.
 */
export class AudioSys {
  constructor(base = 'assets/audio/') {
    this.base = base;
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.buffers = new Map();
    this.missing = new Set();
    this.music = null;          // HTMLAudioElement
    this.musicId = null;
    this.musicOk = false;
    this.musicVol = 0.8;
    this.sfxVol = 0.9;
    this.metronome = true;
    this._unlocked = false;
    this._lastSync = 0;
    this.available = null;      // Set of ids listed in the manifest's `audio` map (null = try everything)
  }

  /** Only ids listed here are fetched; anything else is silent (no 404 noise). */
  setManifest(audioMap) {
    this.available = audioMap ? new Set(Object.keys(audioMap)) : new Set();
    this.srcMap = audioMap || {};
  }
  _src(id) {
    const def = this.srcMap && this.srcMap[id];
    return def && def.src ? this.base + def.src : this.base + id + '.mp3';
  }
  _known(id) { return this.available === null || this.available.has(id); }

  /** Create the AudioContext on the first user gesture. */
  unlock() {
    if (this._unlocked) return;
    this._unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol;
      this.musicGain.connect(this.master);
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.music && this.musicOk) this._attachMusic();
      for (const [id, ab] of this._pending || []) this.ctx.decodeAudioData(ab).then((buf) => this.buffers.set(id, buf)).catch(() => this.missing.add(id));
      this._pending = [];
    } catch (e) {
      console.warn('[audio] no WebAudio:', e.message);
    }
  }

  setMusicVolume(v) { this.musicVol = v; if (this.musicGain) this.musicGain.gain.value = v; if (this.music) this.music.volume = Math.min(1, v); }
  setSfxVolume(v) { this.sfxVol = v; if (this.sfxGain) this.sfxGain.gain.value = v; }

  async loadSfx(ids) {
    await Promise.all(ids.map((id) => this._loadBuffer(id)));
  }

  async _loadBuffer(id) {
    if (this.buffers.has(id) || this.missing.has(id)) return;
    if (!this._known(id)) { this.missing.add(id); return; }
    try {
      const res = await fetch(this._src(id));
      if (!res.ok) throw new Error(String(res.status));
      const ab = await res.arrayBuffer();
      if (!this.ctx) { this._pending = this._pending || []; this._pending.push([id, ab]); return; }
      const buf = await this.ctx.decodeAudioData(ab);
      this.buffers.set(id, buf);
    } catch (e) {
      this.missing.add(id);
    }
  }

  playSfx(id, { vol = 1, rate = 1 } = {}) {
    if (!this.ctx) return;
    const buf = this.buffers.get(id);
    if (!buf) { if (!this.missing.has(id)) this._loadBuffer(id); this._synthFallback(id, vol); return; }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.sfxGain);
    src.start();
  }

  /** Tiny synthesized stand-ins so the game gives audio feedback with no files. */
  _synthFallback(id, vol) {
    if (!this.ctx) return;
    const presets = {
      shoot: [880, 0.05, 'square', 0.15], shoot_beat: [1320, 0.06, 'square', 0.2],
      parry: [1568, 0.15, 'triangle', 0.5], hit: [110, 0.25, 'sawtooth', 0.5],
      dash: [440, 0.08, 'sine', 0.2], jump: [330, 0.08, 'sine', 0.2],
      ui_move: [660, 0.03, 'square', 0.12], ui_confirm: [990, 0.08, 'triangle', 0.25],
      ui_back: [440, 0.06, 'triangle', 0.2], super: [220, 0.6, 'sawtooth', 0.6],
      boss_hit: [260, 0.05, 'square', 0.12], slam: [80, 0.35, 'sawtooth', 0.6],
      bolt: [2200, 0.12, 'sawtooth', 0.3], phase: [520, 0.5, 'triangle', 0.5],
      death: [160, 0.8, 'sawtooth', 0.5], win: [784, 0.4, 'triangle', 0.5],
      type: [1200, 0.01, 'square', 0.06], mouth: [140, 0.3, 'square', 0.3],
    };
    const p = presets[id];
    if (!p) return;
    const [freq, dur, type, gain] = p;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, this.ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.5), this.ctx.currentTime + dur);
    g.gain.setValueAtTime(gain * vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    o.connect(g).connect(this.sfxGain);
    o.start();
    o.stop(this.ctx.currentTime + dur + 0.02);
  }

  /** Metronome click used when no music file exists. */
  tick(downbeat) {
    if (!this.ctx || !this.metronome || this.musicOk) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = downbeat ? 1200 : 800;
    g.gain.setValueAtTime(0.12 * this.musicVol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.05);
    o.connect(g).connect(this.master);
    o.start();
    o.stop(this.ctx.currentTime + 0.06);
  }

  /**
   * Start a music track and align the beat clock so beat 0 == audio 0s.
   * `beat` is the BeatClock, `t` the current game time.
   */
  playMusic(id, beat, t) {
    this.stopMusic();
    this.musicId = id;
    this.musicOk = false;
    if (!id || !this._known(id)) return;
    const el = new Audio();
    el.loop = true;
    el.preload = 'auto';
    el.volume = Math.min(1, this.musicVol);
    el.src = this._src(id);
    el.addEventListener('error', () => { this.musicOk = false; }, { once: true });
    el.addEventListener('canplay', () => {
      this.musicOk = true;
      this._attachMusic();
      el.play().then(() => {
        if (beat) beat.align(this._beatRef.t - el.currentTime);
      }).catch(() => { this.musicOk = false; });
    }, { once: true });
    this.music = el;
    this._beatRef = { beat, t };
  }

  _attachMusic() {
    if (!this.ctx || !this.music || this.music._attached) return;
    try {
      const node = this.ctx.createMediaElementSource(this.music);
      node.connect(this.musicGain);
      this.music._attached = true;
    } catch (e) { /* element already attached elsewhere or unsupported */ }
  }

  stopMusic() {
    if (this.music) { try { this.music.pause(); this.music.removeAttribute('src'); this.music.load(); } catch (e) { /* ignore */ } }
    this.music = null;
    this.musicOk = false;
    this.musicId = null;
  }

  pauseMusic() { if (this.music && this.musicOk) this.music.pause(); }
  resumeMusic() { if (this.music && this.musicOk) this.music.play().catch(() => {}); }

  /** Called every frame: keep the beat clock glued to the music position. */
  update(t, beat) {
    if (this._beatRef) this._beatRef.t = t;
    if (!this.music || !this.musicOk || this.music.paused) return;
    if (t - this._lastSync < 2) return;
    this._lastSync = t;
    const expected = t - beat.t0;
    const actual = this.music.currentTime;
    const dur = this.music.duration || 0;
    let drift = expected - actual;
    if (dur > 0) drift = ((drift % dur) + dur) % dur, drift = drift > dur / 2 ? drift - dur : drift;
    if (Math.abs(drift) > 0.04) beat.align(beat.t0 + drift);
  }
}
