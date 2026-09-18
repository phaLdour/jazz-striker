/**
 * Beat clock. Everything rhythmic (boss attacks, background pulse, UI pulse,
 * on-beat judgement) reads from here. Time source is the game clock `t`
 * (seconds) passed to `update(t)` every frame; music playback re-aligns
 * `t0` so beats line up with the audio.
 */
export class BeatClock {
  constructor(bpm = 100) {
    this.bpm = bpm;
    this.t0 = 0;
    this.now = 0;
    this._lastIdx = -1;
    this._listeners = new Set();
    this.beatsPerBar = 4;
  }
  get beatLen() { return 60 / this.bpm; }
  /** Restart the clock with a new tempo; beat 0 happens at `t`. */
  setBpm(bpm, t = this.now) {
    this.bpm = bpm;
    this.t0 = t;
    this._lastIdx = -1;
  }
  /** Shift the clock so that beat 0 is at absolute game time `t0`. */
  align(t0) { this.t0 = t0; }
  beats(t = this.now) { return (t - this.t0) / this.beatLen; }
  /** 0..1 within the current beat. */
  phase(t = this.now) { const b = this.beats(t); return b - Math.floor(b); }
  /** 0..1 within the current bar (4 beats). */
  barPhase(t = this.now) { const b = this.beats(t) / this.beatsPerBar; return b - Math.floor(b); }
  get beatIndex() { return Math.floor(this.beats()); }
  beatIndexAt(t) { return Math.floor(this.beats(t)); }
  get isDownbeat() { return ((this.beatIndex % this.beatsPerBar) + this.beatsPerBar) % this.beatsPerBar === 0; }
  /** Sharp pulse: 1 exactly on the beat, decaying to 0. */
  pulse(t = this.now, k = 4) { return Math.pow(1 - this.phase(t), k); }
  /** Distance (ms) to the nearest beat. */
  distanceMs(t = this.now) {
    const ph = this.phase(t);
    return Math.min(ph, 1 - ph) * this.beatLen * 1000;
  }
  isOnBeat(toleranceMs = 90, t = this.now) { return this.distanceMs(t) <= toleranceMs; }
  /** Absolute game time of beat number `n`. */
  timeOfBeat(n) { return this.t0 + n * this.beatLen; }
  /** Register a callback (beatIndex) => void. Returns an unsubscribe fn. */
  onBeat(cb) { this._listeners.add(cb); return () => this._listeners.delete(cb); }
  clearListeners() { this._listeners.clear(); }
  update(t) {
    this.now = t;
    const idx = this.beatIndex;
    if (idx !== this._lastIdx) {
      const prev = this._lastIdx;
      this._lastIdx = idx;
      if (prev !== -1 || idx >= 0) for (const cb of this._listeners) cb(idx, this);
    }
  }
}
