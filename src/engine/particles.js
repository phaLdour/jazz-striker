import { RNG } from './rng.js';

/**
 * Pooled particle system with archetypes: note, spark, smoke, dust,
 * confetti, inkSplat. All randomness comes from a seeded RNG owned by the
 * system, so a given seed + emission sequence always looks the same.
 */
const PALETTE = ['#C9A227', '#F3E9D2', '#C97B84', '#2F6F73', '#6B1F2A'];
const NOTES = ['♪', '♫', '♬', '♩'];

export class Particles {
  constructor(seed = 'particles', max = 600) {
    this.rng = new RNG(seed);
    this.max = max;
    this.list = [];
  }
  clear() { this.list.length = 0; }

  emit(type, x, y, opts = {}) {
    const n = opts.count ?? 1;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) this.list.shift();
      const r = this.rng;
      const spread = opts.spread ?? Math.PI * 2;
      const dir = (opts.dir ?? -Math.PI / 2) + r.range(-spread / 2, spread / 2);
      const speed = r.range(opts.speedMin ?? 60, opts.speedMax ?? 260) * (opts.speedScale ?? 1);
      const p = {
        type, x, y, age: 0,
        vx: Math.cos(dir) * speed + (opts.vx || 0),
        vy: Math.sin(dir) * speed + (opts.vy || 0),
        life: r.range(opts.lifeMin ?? 0.5, opts.lifeMax ?? 1.1),
        size: r.range(opts.sizeMin ?? 10, opts.sizeMax ?? 24) * (opts.sizeScale ?? 1),
        rot: r.range(0, Math.PI * 2),
        vr: r.range(-4, 4),
        color: opts.color || r.pick(PALETTE),
        glyph: r.pick(NOTES),
        seed: r.next(),
        gravity: opts.gravity ?? DEFAULT_GRAVITY[type] ?? 0,
        drag: opts.drag ?? DEFAULT_DRAG[type] ?? 0,
        pink: !!opts.pink,
      };
      this.list.push(p);
    }
  }

  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.age += dt;
      if (p.age >= p.life) { L.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.type === 'note') p.x += Math.sin(p.age * 6 + p.seed * 10) * 40 * dt;
    }
  }

  render(ctx) {
    for (const p of this.list) {
      const k = p.age / p.life;
      const fade = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.save();
      ctx.globalAlpha *= fade;
      ctx.translate(p.x, p.y);
      switch (p.type) {
        case 'note': {
          ctx.rotate(Math.sin(p.age * 5 + p.seed * 6) * 0.3);
          ctx.font = `bold ${p.size * 1.6}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#16130F';
          ctx.strokeText(p.glyph, 0, 0);
          ctx.fillStyle = p.pink ? '#FF6FB1' : p.color;
          ctx.fillText(p.glyph, 0, 0);
          break;
        }
        case 'spark': {
          const ang = Math.atan2(p.vy, p.vx);
          ctx.rotate(ang);
          const len = p.size * (1 - k * 0.6);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.size * 0.25 * (1 - k));
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len * 0.4, 0); ctx.stroke();
          break;
        }
        case 'smoke': {
          const r = p.size * (0.6 + k * 1.6);
          ctx.globalAlpha *= 0.35;
          ctx.fillStyle = p.color === '#F3E9D2' ? '#B9B0A0' : p.color;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'dust': {
          const r = p.size * 0.35 * (1 - k * 0.5);
          ctx.fillStyle = 'rgba(230,215,180,0.8)';
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'confetti': {
          ctx.rotate(p.rot);
          ctx.scale(1, Math.abs(Math.cos(p.age * 9 + p.seed * 8)) * 0.9 + 0.1);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
          break;
        }
        case 'inkSplat': {
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color === '#F3E9D2' ? '#16130F' : p.color;
          const blobs = 5;
          for (let i = 0; i < blobs; i++) {
            const a = (i / blobs) * Math.PI * 2 + p.seed * 7;
            const d = p.size * (0.3 + ((p.seed * 13 + i * 3.7) % 1) * 0.6) * Math.min(1, k * 4 + 0.2);
            const r = p.size * (0.25 + ((p.seed * 5 + i * 1.3) % 1) * 0.35);
            ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.beginPath(); ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2); ctx.fill();
          break;
        }
      }
      ctx.restore();
    }
  }
}

const DEFAULT_GRAVITY = { note: -60, spark: 900, smoke: -80, dust: 200, confetti: 350, inkSplat: 0 };
const DEFAULT_DRAG = { note: 1.5, spark: 2, smoke: 2.5, dust: 3, confetti: 1.2, inkSplat: 20 };
