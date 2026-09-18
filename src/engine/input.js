/** Keyboard input with per-frame edge detection and named actions. */
const BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['KeyZ', 'Space', 'KeyK'],
  shoot: ['KeyX', 'KeyJ'],
  dash: ['ShiftLeft', 'ShiftRight', 'KeyC', 'KeyL'],
  super: ['KeyV', 'KeyI'],
  confirm: ['Enter', 'KeyZ', 'Space', 'KeyK'],
  back: ['Escape', 'Backspace'],
  pause: ['Escape'],
  step: ['Period'],
  debug: ['F1'],
  skip: ['Tab'],
};

export class Input {
  constructor(target = window) {
    this.keys = new Set();
    this.justDown = new Set();
    this.justUp = new Set();
    this.typed = [];      // printable characters this frame (for PIN entry)
    this.anyKeyFrame = false;
    this.lastCode = null;
    this.onFirstGesture = null;
    this._gestured = false;
    this._down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.justDown.add(e.code);
      this.anyKeyFrame = true;
      this.lastCode = e.code;
      if (e.key && e.key.length === 1) this.typed.push(e.key);
      if (!this._gestured) { this._gestured = true; this.onFirstGesture && this.onFirstGesture(); }
    };
    this._up = (e) => { this.keys.delete(e.code); this.justUp.add(e.code); };
    this._blur = () => { this.keys.clear(); };
    target.addEventListener('keydown', this._down);
    target.addEventListener('keyup', this._up);
    window.addEventListener('blur', this._blur);
    window.addEventListener('pointerdown', () => {
      if (!this._gestured) { this._gestured = true; this.onFirstGesture && this.onFirstGesture(); }
    });
  }
  _codes(action) { return BINDINGS[action] || [action]; }
  down(action) { return this._codes(action).some((c) => this.keys.has(c)); }
  pressed(action) { return this._codes(action).some((c) => this.justDown.has(c)); }
  released(action) { return this._codes(action).some((c) => this.justUp.has(c)); }
  get anyPressed() { return this.anyKeyFrame; }
  axisX() { return (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0); }
  axisY() { return (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0); }
  /** Call at the END of each frame. */
  endFrame() {
    this.justDown.clear();
    this.justUp.clear();
    this.typed.length = 0;
    this.anyKeyFrame = false;
  }
}
