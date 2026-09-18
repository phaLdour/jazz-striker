// Deterministic pseudo-random helpers. Nothing in the renderer may call
// Math.random — everything visual is derived from `t`, the beat clock and
// these seeded generators.

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function hashInt(n) {
  let x = (n | 0) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** mulberry32 — small, fast, good enough for gameplay/particles. */
export class RNG {
  constructor(seed = 1) {
    this.s = (typeof seed === 'string' ? hashString(seed) : seed >>> 0) || 1;
  }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length) % arr.length]; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  chance(p) { return this.next() < p; }
  fork(salt) { return new RNG((this.s ^ hashString(String(salt))) >>> 0); }
}

/** Stateless hash noise in [0,1) for a given integer cell and salt. */
export function hashNoise(i, salt = 0) {
  return hashInt((i | 0) * 374761393 + (salt | 0) * 668265263) / 4294967296;
}

/** Smooth 1D value noise in [-1,1] over continuous x. Deterministic. */
export function noise1(x, salt = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hashNoise(i, salt) * 2 - 1;
  const b = hashNoise(i + 1, salt) * 2 - 1;
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

/** Deterministic HSL color from a string id. */
export function colorFromId(id, s = 55, l = 45) {
  const h = hashString(id) % 360;
  return `hsl(${h} ${s}% ${l}%)`;
}
