import { colorFromId, hashString } from './rng.js';

/**
 * Asset loader. `assets/manifest.json` maps id -> {src, w, h, pivot:[x,y], frames?:{cols,rows,count}}.
 * Any id that is missing from the manifest, or fails to load, resolves to a
 * placeholder: a flat coloured rectangle with the id written on it, whose
 * colour is derived deterministically from the id. The game therefore runs
 * with zero images present.
 */
export class Assets {
  constructor(base = 'assets/') {
    this.base = base;
    this.manifest = { images: {} };
    this.images = new Map();      // id -> HTMLImageElement (loaded OK)
    this.failed = new Set();
    this.placeholders = new Map();
    this.total = 0;
    this.loaded = 0;
    this.ready = false;
  }

  get progress() { return this.total ? this.loaded / this.total : 1; }

  async loadManifest(url = this.base + 'manifest.json') {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error('manifest ' + res.status);
      const json = await res.json();
      this.manifest = json && json.images ? json : { images: json || {} };
    } catch (e) {
      console.warn('[assets] no manifest, running with placeholders:', e.message);
      this.manifest = { images: {} };
    }
    return this.manifest;
  }

  async loadAll(onProgress) {
    const entries = Object.entries(this.manifest.images || {});
    this.total = entries.length;
    this.loaded = 0;
    const tasks = entries.map(([id, def]) => this._loadImage(id, def).then(() => {
      this.loaded++;
      onProgress && onProgress(this.progress, id);
    }));
    await Promise.all(tasks);
    this.ready = true;
    onProgress && onProgress(1, null);
  }

  _loadImage(id, def) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { this.images.set(id, img); resolve(); };
      img.onerror = () => { this.failed.add(id); resolve(); };
      const src = def.src || '';
      img.src = /^(https?:)?\//.test(src) || src.startsWith('data:') ? src : this.base + src;
    });
  }

  has(id) { return this.images.has(id); }
  ids() { return Object.keys(this.manifest.images || {}); }

  /**
   * Returns {img, w, h, pivot:[px,py], frames, placeholder}.
   * `w`/`h` are fallback sizes for placeholders of unknown ids.
   */
  get(id, w = 128, h = 128) {
    const def = (this.manifest.images || {})[id];
    const img = this.images.get(id);
    if (img && def) {
      const fw = def.frames ? Math.floor(img.width / def.frames.cols) : img.width;
      const fh = def.frames ? Math.floor(img.height / def.frames.rows) : img.height;
      return { img, w: def.frames ? fw : (def.w || fw), h: def.frames ? fh : (def.h || fh), fw, fh, pivot: def.pivot || [0.5, 1], frames: def.frames || null, placeholder: false };
    }
    const pw = def && def.w ? def.w : w;
    const ph = def && def.h ? def.h : h;
    const key = id + '|' + pw + 'x' + ph;
    let p = this.placeholders.get(key);
    if (!p) {
      p = this._makePlaceholder(id, pw, ph);
      this.placeholders.set(key, p);
    }
    return { img: p, w: pw, h: ph, fw: pw, fh: ph, pivot: (def && def.pivot) || [0.5, 1], frames: null, placeholder: true };
  }

  _makePlaceholder(id, w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w));
    c.height = Math.max(2, Math.round(h));
    const g = c.getContext('2d');
    const hue = hashString(id) % 360;
    g.fillStyle = `hsl(${hue} 45% 42%)`;
    const r = Math.min(w, h) >= 400 ? 0 : Math.min(24, Math.min(w, h) * 0.18);
    roundRect(g, 0, 0, c.width, c.height, r);
    g.fill();
    g.strokeStyle = `hsl(${hue} 55% 18%)`;
    g.lineWidth = Math.max(2, Math.min(w, h) * 0.04);
    roundRect(g, g.lineWidth / 2, g.lineWidth / 2, c.width - g.lineWidth, c.height - g.lineWidth, r);
    g.stroke();
    // id text (shrunk to fit)
    const size = Math.max(9, Math.min(28, Math.min(w / (id.length * 0.62), h * 0.35)));
    g.font = `bold ${size}px monospace`;
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(id, c.width / 2, c.height / 2, c.width - 4);
    return c;
  }

  /**
   * Draw an image by id, positioned by its pivot.
   * opts: rot (rad), sx, sy, alpha, frame, flip, w, h (fallback placeholder size), pivot override.
   */
  draw(ctx, id, x, y, opts = {}) {
    const a = this.get(id, opts.w || 128, opts.h || 128);
    const pivot = opts.pivot || a.pivot;
    const sx = (opts.sx ?? opts.scale ?? 1) * (opts.flip ? -1 : 1);
    const sy = opts.sy ?? opts.scale ?? 1;
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    ctx.scale(sx, sy);
    if (opts.alpha !== undefined && opts.alpha !== 1) ctx.globalAlpha *= opts.alpha;
    let dw = a.w, dh = a.h;
    if (opts.fit) {   // scale to fit inside [w, h], keeping aspect
      const k = Math.min(opts.fit[0] / dw, opts.fit[1] / dh);
      dw *= k; dh *= k;
    } else if (opts.dw || opts.dh) {
      dw = opts.dw || a.w * (opts.dh / a.h); dh = opts.dh || a.h * (opts.dw / a.w);
    }
    const f = a.frames ? ((opts.frame || 0) % a.frames.count + a.frames.count) % a.frames.count : 0;
    const cx = a.frames ? (f % a.frames.cols) * a.fw : 0, cy = a.frames ? Math.floor(f / a.frames.cols) * a.fh : 0;
    const src = opts.tint ? this.tinted(a.img, cx, cy, a.fw, a.fh, opts.tint) : a.img;
    if (opts.tint) ctx.drawImage(src, 0, 0, a.fw, a.fh, -pivot[0] * dw, -pivot[1] * dh, dw, dh);
    else ctx.drawImage(src, cx, cy, a.fw, a.fh, -pivot[0] * dw, -pivot[1] * dh, dw, dh);
    ctx.restore();
  }

  /**
   * A copy of a (sub)image with a colour laid over its opaque pixels, via a scratch canvas.
   * The scene canvas is opaque, so 'source-atop' cannot be used on it directly.
   */
  tinted(img, sx, sy, sw, sh, color) {
    const s = this._scratch || (this._scratch = document.createElement('canvas'));
    if (s.width < sw || s.height < sh) { s.width = Math.max(s.width, sw); s.height = Math.max(s.height, sh); }
    const g = s.getContext('2d');
    g.clearRect(0, 0, s.width, s.height);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = color;
    g.fillRect(0, 0, sw, sh);
    g.globalCompositeOperation = 'source-over';
    // return a view: callers draw the top-left sw x sh region
    this._scratchRect = [sw, sh];
    return s;
  }
}

export function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export { colorFromId };
