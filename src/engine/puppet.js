/**
 * Cut-out puppet rig: a hierarchical bone tree. Each bone has a name, parent,
 * rest transform (x, y, rot, scale), an image id, a pivot and a z order.
 * Clips are pure functions of (puppet, clipTime, globalTime, beatPhase) that
 * set the *pose* offsets of bones; rendering sorts by z.
 */
import { noise1 } from './rng.js';
import RIGS from '../data/rigs.json';

const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const easeIn = (k) => Math.pow(clamp(k, 0, 1), 3);

export class Bone {
  constructor(def) {
    this.name = def.name;
    this.parent = def.parent || null;
    this.x = def.x || 0;           // rest
    this.y = def.y || 0;
    this.rot = def.rot || 0;
    this.scale = def.scale || 1;
    this.image = def.image || null;
    this.pivot = def.pivot || [0.5, 0.5];
    this.z = def.z || 0;
    this.w = def.w || 64;          // placeholder / fallback size
    this.h = def.h || 64;
    this.len = def.len || 0;
    // pose offsets (reset each frame)
    this.px = 0; this.py = 0; this.prot = 0; this.pscale = 1;
    this.visible = true;
    this.alpha = 1;
    this.frame = 0;
    // computed world transform
    this.wx = 0; this.wy = 0; this.wrot = 0; this.wscale = 1;
  }
  resetPose() { this.px = 0; this.py = 0; this.prot = 0; this.pscale = 1; this.visible = true; this.alpha = 1; }
}

export class Puppet {
  constructor(prefix, boneDefs, opts = {}) {
    this.prefix = prefix;
    this.bones = new Map();
    this.list = [];
    for (const d of boneDefs) {
      const b = new Bone({ ...d, image: d.image === undefined ? `${prefix}_${d.name}` : d.image });
      this.bones.set(b.name, b);
      this.list.push(b);
    }
    this.sorted = [...this.list].sort((a, b) => a.z - b.z);
    this.x = 0;
    this.y = 0;
    this.scale = opts.scale || 1;
    this.mirror = false;
    this.clip = 'idle';
    this.clipStart = 0;
    this.clipParams = {};
    this.face = 'neutral';
    this.rootRot = 0;
    this.rootY = 0;
    this.rootX = 0;
    this.tint = null;      // e.g. 'rgba(255,255,255,0.6)' flash overlay
    this.squash = 1;       // y scale (x inverse) for landing squash
    this.bpm = 120;
    this.clips = { ...CLIPS, ...(opts.clips || {}) };
    this.heads = opts.heads || null;   // face -> image id (art rigs swap the whole head)
  }
  bone(name) { return this.bones.get(name); }
  setClip(name, t, params = {}) {
    if (this.clip !== name) { this.clip = name; this.clipStart = t; }
    this.clipParams = params;
  }
  clipTime(t) { return t - this.clipStart; }

  update(t, phase = 0) {
    for (const b of this.list) b.resetPose();
    this.rootRot = 0; this.rootY = 0; this.rootX = 0; this.squash = 1;
    const face = this.bone('face');
    if (face) face.image = `${this.prefix}_face_${this.face}`;
    const clip = this.clips[this.clip] || this.clips.idle;
    clip(this, t - this.clipStart, t, phase, this.clipParams);
    if (this.heads) {
      const hd = this.bone('head');
      if (hd) hd.image = this.heads[this.face] || this.heads.neutral || hd.image;
    }
    this._computeWorld();
  }

  _computeWorld() {
    for (const b of this.list) {
      const p = b.parent ? this.bones.get(b.parent) : null;
      const lx = b.x + b.px, ly = b.y + b.py;
      const lr = b.rot + b.prot, ls = b.scale * b.pscale;
      if (!p) { b.wx = lx; b.wy = ly; b.wrot = lr; b.wscale = ls; continue; }
      const c = Math.cos(p.wrot), s = Math.sin(p.wrot);
      b.wx = p.wx + (lx * c - ly * s) * p.wscale;
      b.wy = p.wy + (lx * s + ly * c) * p.wscale;
      b.wrot = p.wrot + lr;
      b.wscale = p.wscale * ls;
    }
  }

  /** World position of a bone (after update), in scene coordinates. */
  bonePos(name) {
    const b = this.bones.get(name);
    if (!b) return { x: this.x, y: this.y };
    const mx = this.mirror ? -1 : 1;
    const c = Math.cos(this.rootRot), s = Math.sin(this.rootRot);
    const bx = b.wx * mx, by = b.wy;
    return {
      x: this.x + this.rootX + (bx * c - by * s) * this.scale / this.squash,
      y: this.y + this.rootY + (bx * s + by * c) * this.scale * this.squash,
    };
  }

  render(ctx, assets, opts = {}) {
    ctx.save();
    ctx.translate(this.x + this.rootX, this.y + this.rootY);
    ctx.rotate(this.rootRot);
    ctx.scale(this.scale * (this.mirror ? -1 : 1) / this.squash, this.scale * this.squash);
    if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
    for (const b of this.sorted) {
      if (!b.visible || !b.image) continue;
      const a = assets.get(b.image, b.w, b.h);
      ctx.save();
      ctx.translate(b.wx, b.wy);
      ctx.rotate(b.wrot);
      ctx.scale(b.wscale, b.wscale);
      if (b.alpha !== 1) ctx.globalAlpha *= b.alpha;
      const dw = a.placeholder ? b.w : a.w, dh = a.placeholder ? b.h : a.h;
      const pv = a.placeholder ? b.pivot : (a.pivot || b.pivot);
      const f = a.frames ? ((b.frame | 0) % a.frames.count + a.frames.count) % a.frames.count : 0;
      const cx = a.frames ? (f % a.frames.cols) * a.fw : 0, cy = a.frames ? Math.floor(f / a.frames.cols) * a.fh : 0;
      if (this.tint && assets.tinted) {
        const src = assets.tinted(a.img, cx, cy, a.fw, a.fh, this.tint);
        ctx.drawImage(src, 0, 0, a.fw, a.fh, -pv[0] * dw, -pv[1] * dh, dw, dh);
      } else {
        ctx.drawImage(a.img, cx, cy, a.fw, a.fh, -pv[0] * dw, -pv[1] * dh, dw, dh);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Humanoid rig factory — part names from DESIGN.md §6, facing RIGHT.  */
/* ------------------------------------------------------------------ */

const HUMANOID = {
  // proportions in rig units; origin = between the feet on the ground.
  hipY: 265,
  torsoH: 200, torsoW: 140,
  headW: 130, headH: 140,
  armUpper: 95, armLower: 90, armW: 44,
  legUpper: 120, legLower: 110, legW: 56,
};

/**
 * @param {string} prefix  image id prefix, e.g. 'striker' -> 'striker_head'
 * @param {object} opts    {scale, hat, extraArms, instrument:{w,h,pivot,x,y}, bulk}
 */
export function createHumanoidRig(prefix, opts = {}) {
  const P = { ...HUMANOID, ...(opts.proportions || {}) };
  const bulk = opts.bulk || 1;  // widens torso/limbs for hulking bosses
  const defs = [
    { name: 'root', image: null, x: 0, y: -P.hipY, z: 0 },
    { name: 'torso', parent: 'root', pivot: [0.5, 0.95], w: P.torsoW * bulk, h: P.torsoH, z: 5 },
    { name: 'head', parent: 'torso', y: -P.torsoH * 0.9, pivot: [0.5, 0.92], w: P.headW, h: P.headH, z: 6 },
    { name: 'face', parent: 'head', x: P.headW * 0.22, y: -P.headH * 0.45, pivot: [0.5, 0.5], w: P.headW * 0.5, h: P.headH * 0.4, z: 6.5, image: `${prefix}_face_neutral` },
    // back arm
    { name: 'arm_upper_back', parent: 'torso', x: -P.torsoW * 0.15 * bulk, y: -P.torsoH * 0.8, pivot: [0.5, 0.1], w: P.armW * bulk, h: P.armUpper + 16, len: P.armUpper, z: 1 },
    { name: 'arm_lower_back', parent: 'arm_upper_back', y: P.armUpper, pivot: [0.5, 0.1], w: P.armW * 0.9 * bulk, h: P.armLower + 14, len: P.armLower, z: 1 },
    { name: 'hand_back', parent: 'arm_lower_back', y: P.armLower, pivot: [0.5, 0.2], w: 60 * bulk, h: 60 * bulk, z: 1.5 },
    // front arm
    { name: 'arm_upper_front', parent: 'torso', x: P.torsoW * 0.15 * bulk, y: -P.torsoH * 0.8, pivot: [0.5, 0.1], w: P.armW * bulk, h: P.armUpper + 16, len: P.armUpper, z: 8 },
    { name: 'arm_lower_front', parent: 'arm_upper_front', y: P.armUpper, pivot: [0.5, 0.1], w: P.armW * 0.9 * bulk, h: P.armLower + 14, len: P.armLower, z: 8 },
    { name: 'hand_front', parent: 'arm_lower_front', y: P.armLower, pivot: [0.5, 0.2], w: 60 * bulk, h: 60 * bulk, z: 9 },
    // back leg
    { name: 'leg_upper_back', parent: 'root', x: -P.torsoW * 0.15, pivot: [0.5, 0.1], w: P.legW * bulk, h: P.legUpper + 16, len: P.legUpper, z: 2 },
    { name: 'leg_lower_back', parent: 'leg_upper_back', y: P.legUpper, pivot: [0.5, 0.1], w: P.legW * 0.85 * bulk, h: P.legLower + 14, len: P.legLower, z: 2 },
    { name: 'foot_back', parent: 'leg_lower_back', y: P.legLower, pivot: [0.3, 0.3], w: 100, h: 46, z: 2.5 },
    // front leg
    { name: 'leg_upper_front', parent: 'root', x: P.torsoW * 0.15, pivot: [0.5, 0.1], w: P.legW * bulk, h: P.legUpper + 16, len: P.legUpper, z: 4 },
    { name: 'leg_lower_front', parent: 'leg_upper_front', y: P.legUpper, pivot: [0.5, 0.1], w: P.legW * 0.85 * bulk, h: P.legLower + 14, len: P.legLower, z: 4 },
    { name: 'foot_front', parent: 'leg_lower_front', y: P.legLower, pivot: [0.3, 0.3], w: 100, h: 46, z: 4.5 },
  ];
  const inst = opts.instrument || { w: 170, h: 60, pivot: [0.15, 0.5], x: 10, y: 10, rot: -0.2 };
  defs.push({ name: 'instrument', parent: 'hand_front', x: inst.x || 0, y: inst.y || 0, rot: inst.rot || 0, pivot: inst.pivot || [0.15, 0.5], w: inst.w, h: inst.h, z: 8.5 });
  if (opts.hat !== false) defs.push({ name: 'hat', parent: 'head', y: -P.headH * 0.88, pivot: [0.5, 0.85], w: P.headW * 1.15, h: P.headH * 0.5, z: 7 });
  if (opts.extraArms) {
    // Drummer: a second pair of arms lower on the torso.
    defs.push(
      { name: 'arm_upper_back2', parent: 'torso', x: -P.torsoW * 0.2 * bulk, y: -P.torsoH * 0.45, pivot: [0.5, 0.1], w: P.armW * bulk, h: P.armUpper + 16, len: P.armUpper, z: 0.8, image: `${prefix}_arm_upper_back` },
      { name: 'arm_lower_back2', parent: 'arm_upper_back2', y: P.armUpper, pivot: [0.5, 0.1], w: P.armW * 0.9 * bulk, h: P.armLower + 14, len: P.armLower, z: 0.8, image: `${prefix}_arm_lower_back` },
      { name: 'hand_back2', parent: 'arm_lower_back2', y: P.armLower, pivot: [0.5, 0.2], w: 60 * bulk, h: 60 * bulk, z: 1.2, image: `${prefix}_hand_back` },
      { name: 'arm_upper_front2', parent: 'torso', x: P.torsoW * 0.2 * bulk, y: -P.torsoH * 0.45, pivot: [0.5, 0.1], w: P.armW * bulk, h: P.armUpper + 16, len: P.armUpper, z: 8.2, image: `${prefix}_arm_upper_front` },
      { name: 'arm_lower_front2', parent: 'arm_upper_front2', y: P.armUpper, pivot: [0.5, 0.1], w: P.armW * 0.9 * bulk, h: P.armLower + 14, len: P.armLower, z: 8.2, image: `${prefix}_arm_lower_front` },
      { name: 'hand_front2', parent: 'arm_lower_front2', y: P.armLower, pivot: [0.5, 0.2], w: 60 * bulk, h: 60 * bulk, z: 9.2, image: `${prefix}_hand_front` },
    );
  }
  const p = new Puppet(prefix, defs, { scale: opts.scale || 1, clips: opts.clips });
  p.rigHeight = P.hipY + P.torsoH * 0.9 + P.headH;
  p.rigWidth = P.torsoW * bulk * 1.6;
  return p;
}

/**
 * Art rig from src/data/rigs.json (generated by tools/build_art.py from the
 * paper-doll kits): bone offsets are in sheet pixels, pivots are on the joints.
 * opts.height = desired standing height in scene px (sets the puppet scale).
 */
export function createArtRig(prefix, rigDef, opts = {}) {
  const defs = rigDef.bones.map((b) => ({ ...b, pivot: b.pivot || [0.5, 0.5], w: b.w || 64, h: b.h || 64, image: b.image === undefined ? null : b.image }));
  const p = new Puppet(prefix, defs, { scale: opts.height ? opts.height / rigDef.height : (opts.scale || 1), clips: opts.clips, heads: rigDef.heads });
  p.rigHeight = rigDef.height;
  p.rigWidth = rigDef.width || 200;
  p.art = true;
  return p;
}

/** Real art rig when tools/build_art.py produced one, else the placeholder humanoid. */
export function createRig(prefix, opts = {}) {
  if (RIGS[prefix]) return createArtRig(prefix, RIGS[prefix], opts);
  return createHumanoidRig(prefix, opts);
}

/* ------------------------------------------------------------------ */
/* Clips                                                               */
/* ------------------------------------------------------------------ */

function setArm(p, side, upper, lower, hand = 0) {
  const u = p.bone(`arm_upper_${side}`), l = p.bone(`arm_lower_${side}`), h = p.bone(`hand_${side}`);
  if (u) u.prot = upper; if (l) l.prot = lower; if (h) h.prot = hand;
}
function setLeg(p, side, upper, lower, foot = 0) {
  const u = p.bone(`leg_upper_${side}`), l = p.bone(`leg_lower_${side}`), f = p.bone(`foot_${side}`);
  if (u) u.prot = upper; if (l) l.prot = lower; if (f) f.prot = foot;
}
function head(p, rot, dy = 0) { const h = p.bone('head'); if (h) { h.prot = rot; h.py = dy; } }
function torso(p, rot, dy = 0) { const t = p.bone('torso'); if (t) { t.prot = rot; t.py = dy; } }
function hat(p, dy, rot = 0) { const h = p.bone('hat'); if (h) { h.py = dy; h.prot = rot; } }
function skirt(p, rot) { const s = p.bone('skirt'); if (s) s.prot = rot; }
function extraArms(p, ph, amp = 0.4) {
  if (!p.bone('arm_upper_back2')) return;
  const s = Math.sin(ph * TAU);
  setArm(p, 'back2', -0.6 + s * amp, -1.2, 0);
  setArm(p, 'front2', -0.6 - s * amp, -1.2, 0);
}

export const CLIPS = {
  idle(p, s, t, ph) {
    const bob = -Math.abs(Math.sin(ph * Math.PI)) * 10;
    p.rootY = bob;
    p.squash = 1 + Math.sin(ph * TAU) * 0.015;
    torso(p, Math.sin(ph * TAU) * 0.03);
    head(p, Math.sin(ph * TAU + 0.5) * 0.06);
    hat(p, Math.sin(ph * TAU) * -3);
    setArm(p, 'back', 0.25 + Math.sin(ph * TAU) * 0.08, -0.5, 0);
    setArm(p, 'front', -0.35 + Math.sin(ph * TAU) * 0.08, -0.9, -0.2);
    setLeg(p, 'back', 0.08, -0.05, 0);
    setLeg(p, 'front', -0.08, 0.05, 0);
    skirt(p, Math.sin(ph * TAU) * 0.03);
    extraArms(p, ph, 0.2);
  },
  run(p, s, t, ph) {
    const f = s * 12;  // rad/s
    const sw = Math.sin(f), cs = Math.cos(f);
    p.rootY = -Math.abs(Math.sin(f)) * 14;
    torso(p, 0.22);
    head(p, -0.12 + Math.sin(f * 2) * 0.04);
    hat(p, Math.abs(Math.sin(f)) * -4, -0.1);
    setLeg(p, 'front', sw * 0.9, Math.max(0, -cs) * 1.3 + 0.1, 0.2);
    setLeg(p, 'back', -sw * 0.9, Math.max(0, cs) * 1.3 + 0.1, 0.2);
    setArm(p, 'front', -0.5 - sw * 0.9, -1.4, -0.2);
    setArm(p, 'back', -0.5 + sw * 0.9, -1.4, 0);
    skirt(p, sw * 0.12);
    extraArms(p, s * 2, 0.6);
    if (p.heads && p.heads.determined) p.face = 'determined';
  },
  jump(p, s, t, ph) {
    const k = easeOut(s * 4);
    torso(p, -0.15 * k);
    head(p, -0.2 * k);
    hat(p, -10 * k, -0.2 * k);
    setLeg(p, 'front', -0.9 * k, 1.5 * k, 0.4);
    setLeg(p, 'back', 0.5 * k, 0.9 * k, 0.3);
    setArm(p, 'front', -2.4 * k, -0.4, 0);
    setArm(p, 'back', -1.6 * k, -0.6, 0);
    extraArms(p, 0.25, 0.4);
  },
  fall(p, s, t, ph) {
    const k = easeOut(s * 3);
    torso(p, 0.1 * k);
    head(p, 0.15 * k);
    hat(p, -14 * k, 0.15);
    setLeg(p, 'front', 0.4 * k, 0.3, 0.3);
    setLeg(p, 'back', -0.5 * k, 0.4, 0.3);
    setArm(p, 'front', -2.9 * k, 0.2, 0);
    setArm(p, 'back', -2.6 * k, 0.2, 0);
    extraArms(p, 0.5, 0.4);
  },
  dash(p, s, t, ph) {
    torso(p, 0.7);
    head(p, -0.35);
    hat(p, -6, -0.25);
    setLeg(p, 'front', -0.9, 0.2, 0.5);
    setLeg(p, 'back', 1.0, 0.1, 0.5);
    setArm(p, 'front', 1.6, 0.3, 0);
    setArm(p, 'back', 1.9, 0.3, 0);
    p.rootY = -30;
    extraArms(p, 0.75, 0.2);
  },
  hit(p, s, t, ph) {
    const k = 1 - easeOut(s * 2.2);
    torso(p, -0.45 * k);
    head(p, -0.5 * k, 4 * k);
    hat(p, -22 * k, -0.4 * k);
    setArm(p, 'front', -2.2 * k, -0.8 * k, 0);
    setArm(p, 'back', -2.0 * k, -0.6 * k, 0);
    setLeg(p, 'front', -0.5 * k, 0.6 * k, 0);
    setLeg(p, 'back', 0.5 * k, 0.4 * k, 0);
    p.rootY = -8 * k;
    p.face = 'hurt';
  },
  shoot(p, s, t, ph, params) {
    const recoil = Math.exp(-s * 12) * 0.12 + (params && params.kick ? params.kick : 0);
    const moving = params && params.moving;
    if (moving) CLIPS.run(p, s, t, ph); else CLIPS.idle(p, s, t, ph);
    torso(p, (moving ? 0.22 : 0) - recoil);
    head(p, -0.15 - recoil);
    // trumpet raised to the mouth
    setArm(p, 'front', -2.0 - recoil * 2, -1.0, 0.3);
    setArm(p, 'back', -1.6, -1.3, 0.2);
    const inst = p.bone('instrument');
    if (inst) { inst.prot = 1.0; inst.px = -10; inst.py = 8; }
    p.face = 'shout';
  },
  death(p, s, t, ph) {
    const k = easeIn(Math.min(1, s / 0.8));
    p.rootRot = -Math.PI / 2 * k;
    p.rootY = -60 * Math.sin(Math.min(1, s / 0.8) * Math.PI) + 40 * k;
    p.rootX = -40 * k;
    const flail = Math.sin(s * 20) * (1 - k) * 0.5;
    setArm(p, 'front', -2.5 + flail, 0.3, 0);
    setArm(p, 'back', -2.8 - flail, 0.3, 0);
    setLeg(p, 'front', 0.3 * k, 0.4 * k, 0);
    setLeg(p, 'back', -0.3 * k, 0.4 * k, 0);
    head(p, 0.5 * k);
    hat(p, -40 * k - 20 * Math.sin(Math.min(1, s / 0.6) * Math.PI), 0.9 * k);
    p.face = 'hurt';
  },
  /** Generic boss idle: heavy beat-synced bob + breathing + instrument sway. */
  bossIdle(p, s, t, ph) {
    p.face = 'neutral';
    const pulse = Math.pow(1 - ph, 3);
    p.rootY = -pulse * 18;
    p.squash = 1 + pulse * 0.04;
    torso(p, Math.sin(ph * TAU) * 0.025 + 0.05, pulse * -4);
    head(p, -0.05 + Math.sin(t * 1.5) * 0.05, Math.sin(t * 2) * 2);
    hat(p, -pulse * 8, Math.sin(t * 1.5) * 0.05);
    setArm(p, 'back', 0.5 + Math.sin(ph * TAU) * 0.1, -0.7, 0);
    setArm(p, 'front', -0.9 + Math.sin(ph * TAU + 1) * 0.12, -1.2, -0.4);
    setLeg(p, 'back', 0.15, -0.08, 0);
    setLeg(p, 'front', -0.15, 0.08, 0);
    skirt(p, Math.sin(ph * TAU) * 0.05 + Math.sin(t * 1.3) * 0.03);
    const inst = p.bone('instrument');
    if (inst) inst.prot = Math.sin(t * 2) * 0.05;
    extraArms(p, ph, 0.5);
  },
  bossWindup(p, s, t, ph) {
    const k = easeOut(s * 3);
    torso(p, -0.35 * k, -10 * k);
    head(p, -0.2 * k);
    setArm(p, 'front', -2.8 * k, -0.4, 0);
    setArm(p, 'back', -2.6 * k, -0.4, 0);
    setLeg(p, 'front', -0.3 * k, 0.5 * k, 0);
    setLeg(p, 'back', 0.3 * k, 0.5 * k, 0);
    p.rootY = 20 * k;
    p.squash = 1 - 0.06 * k;
    p.face = 'shout';
    extraArms(p, 0.25, 0.9);
  },
  bossSlam(p, s, t, ph) {
    const k = easeOut(s * 8);
    torso(p, 0.55 * k, 10 * k);
    head(p, 0.3 * k);
    setArm(p, 'front', 0.9 * k - 0.4, 0.1, 0.3);
    setArm(p, 'back', 0.8 * k - 0.4, 0.1, 0);
    setLeg(p, 'front', -0.7 * k, 1.2 * k, 0.2);
    setLeg(p, 'back', 0.4 * k, 0.6 * k, 0.2);
    p.squash = 1 - 0.12 * Math.exp(-s * 6);
    p.face = 'shout';
    extraArms(p, 0.75, 0.9);
  },
  bossJump(p, s, t, ph) { CLIPS.jump(p, s, t, ph); p.face = 'shout'; },
  bossCharge(p, s, t, ph) {
    CLIPS.run(p, s, t, ph);
    torso(p, 0.45);
    skirt(p, -0.25);
    const inst = p.bone('instrument');
    if (inst) inst.prot = -0.6 + Math.sin(s * 12) * 0.2;
    p.face = 'shout';
  },
  bossHit(p, s, t, ph) {
    const k = 1 - easeOut(s * 3);
    CLIPS.bossIdle(p, s, t, ph);
    torso(p, -0.25 * k);
    head(p, -0.35 * k);
    p.face = 'hurt';
  },
  bossDeath(p, s, t, ph) { CLIPS.death(p, s, t, ph); },
  /** Sing / shout pose (Vocalist, Guitarist taunts). */
  bossSing(p, s, t, ph) {
    CLIPS.bossIdle(p, s, t, ph);
    head(p, -0.3, -10);
    setArm(p, 'front', -2.6, -0.3, 0);
    setArm(p, 'back', 0.9, -0.2, 0);
    p.face = 'shout';
    const face = p.bone('face');
    if (face) face.pscale = 1.25 + Math.sin(t * 14) * 0.15;
  },
};

export function registerClip(name, fn) { CLIPS[name] = fn; }
