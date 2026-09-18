/** Art-deco drawing helpers + text utilities. All procedural, no images required. */
import { W, H } from '../engine/canvas.js';
import { roundRect } from '../engine/assets.js';

export const C = {
  cream: '#F3E9D2', ink: '#16130F', gold: '#C9A227', burg: '#6B1F2A', teal: '#2F6F73', rose: '#C97B84', pink: '#FF6FB1',
  paper: '#E8DBBE', shadow: 'rgba(0,0,0,0.55)',
};

export function text(ctx, str, x, y, o = {}) {
  const size = o.size || 32;
  const font = o.font || 'Georgia, "Times New Roman", serif';
  ctx.save();
  ctx.font = `${o.weight || 'bold'} ${size}px ${font}`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.shadow) {
    ctx.fillStyle = typeof o.shadow === 'string' ? o.shadow : 'rgba(0,0,0,0.6)';
    ctx.fillText(str, x + (o.shadowDx ?? 3), y + (o.shadowDy ?? 4));
  }
  if (o.stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.strokeWidth || Math.max(2, size * 0.12);
    ctx.strokeStyle = o.stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = o.color || C.cream;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function measure(ctx, str, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 'bold'} ${o.size || 32}px ${o.font || 'Georgia, serif'}`;
  const m = ctx.measureText(str).width;
  ctx.restore();
  return m;
}

/** Word-wrap text into lines that fit maxWidth. */
export function wrap(ctx, str, maxWidth, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 'bold'} ${o.size || 32}px ${o.font || 'Georgia, serif'}`;
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
}

/** Art-deco panel: dark fill, gold double border, corner sunbursts. */
export function panel(ctx, x, y, w, h, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.fillStyle = o.fill || 'rgba(22,19,15,0.88)';
  roundRect(ctx, x, y, w, h, o.radius ?? 10);
  ctx.fill();
  ctx.strokeStyle = o.border || C.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, o.radius ?? 10);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + 10, y + 10, w - 20, h - 20, Math.max(2, (o.radius ?? 10) - 4));
  ctx.stroke();
  if (o.corners !== false) {
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = o.border || C.gold;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 3) * (Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(14 + Math.cos(a) * 28, 14 + Math.sin(a) * 28); ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Sunburst rays behind a title (deterministic). */
export function sunburst(ctx, x, y, r, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * (o.speed ?? 0.15));
  const n = o.rays || 24;
  ctx.fillStyle = o.color || 'rgba(201,162,39,0.12)';
  for (let i = 0; i < n; i += 2) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** Film-reel frame around a rect (cutscene panels). */
export function filmFrame(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.fillStyle = C.ink;
  ctx.fillRect(x - 60, y - 40, w + 120, h + 80);
  ctx.fillStyle = '#F3E9D2';
  const step = 48;
  const off = (t * 40) % step;
  for (let i = -1; i < (w + 120) / step + 1; i++) {
    const px = x - 60 + i * step - off;
    roundRect(ctx, px + 10, y - 30, 24, 18, 4); ctx.fill();
    roundRect(ctx, px + 10, y + h + 12, 24, 18, 4); ctx.fill();
  }
  ctx.restore();
}

/** Spotlight cone from the top (menus, results). */
export function spotlight(ctx, x, targetX, targetY, t, o = {}) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sway = Math.sin(t * 0.7 + (o.phase || 0)) * 40;
  const g = ctx.createLinearGradient(0, 0, 0, targetY);
  g.addColorStop(0, `rgba(255,240,200,${o.alpha ?? 0.18})`);
  g.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 30, -10); ctx.lineTo(x + 30, -10);
  ctx.lineTo(targetX + sway + (o.width || 260), targetY); ctx.lineTo(targetX + sway - (o.width || 260), targetY);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Vertical menu list with an animated selector. */
export function menuList(ctx, items, selected, x, y, t, o = {}) {
  const gap = o.gap || 74;
  items.forEach((label, i) => {
    const yy = y + i * gap;
    const sel = i === selected;
    const pulse = sel ? 1 + Math.sin(t * 6) * 0.03 : 1;
    if (sel) {
      ctx.save();
      ctx.fillStyle = 'rgba(201,162,39,0.18)';
      roundRect(ctx, x - (o.width || 420) / 2 - 20, yy - gap * 0.4, (o.width || 420) + 40, gap * 0.8, 8); ctx.fill();
      ctx.restore();
      text(ctx, '♪', x - (o.width || 420) / 2 - 6 + Math.sin(t * 5) * 4, yy, { size: 34 * pulse, color: C.gold, align: 'center' });
    }
    text(ctx, label, x, yy, { size: (o.size || 40) * pulse, color: sel ? C.gold : C.cream, align: 'center', font: o.font, shadow: true });
  });
}

/** Full-screen dark backdrop with faint deco chevrons (menus). */
export function backdrop(ctx, t, color = '#1B1710') {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = 'rgba(201,162,39,0.07)';
  ctx.lineWidth = 3;
  const s = 120;
  for (let y = -s; y < H + s; y += s) {
    for (let x = -s; x < W + s; x += s) {
      const o = ((x / s + y / s) % 2 === 0 ? 1 : -1) * 14;
      ctx.beginPath(); ctx.moveTo(x, y + s / 2 + o); ctx.lineTo(x + s / 2, y + o); ctx.lineTo(x + s, y + s / 2 + o); ctx.stroke();
    }
  }
  ctx.restore();
}
