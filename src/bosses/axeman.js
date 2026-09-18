/**
 * AXEMAN — hulking baritone-sax player. Loading dock, rain, neon "AXE".
 * Signature: ground slams, sound-wave arcs, charging sax swing. BPM 100.
 */
import { GOLD, BURG } from '../engine/attacks.js';

/* ---- attack primitives as generators ---- */

function* slam(A, { count = 1, speed = 650, height = 110 } = {}) {
  const { boss, make, spawn } = A;
  for (let i = 0; i < count; i++) {
    boss.setClip('bossWindup');
    yield 1;
    boss.setClip('bossSlam', 1.5);
    spawn(make.groundSlam({ x: boss.x, speed, height, color: GOLD }));
    yield i < count - 1 ? 1 : 2;
  }
}

function* saxArc(A, { count = 3, parryEvery = 2, gap = 1 } = {}) {
  const { boss, make, spawn, player, ground } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const from = boss.instrumentPos();
    const dx = (player.x + A.rng.range(-120, 120)) - from.x;
    const flight = 1.1;                 // seconds in the air
    const g = 1400;
    const vx = dx / flight;
    const vy = (ground - 40 - from.y - 0.5 * g * flight * flight) / flight;
    spawn(make.projectile({ x: from.x, y: from.y, vx, vy, gravity: g, r: 30, parryable: (i % parryEvery) === parryEvery - 1, color: GOLD, kind: 'note', life: 4 }));
    A.F.particles.emit('note', from.x, from.y, { count: 3, dir: -Math.PI / 2, spread: 1.2 });
    yield gap;
  }
  boss.setClip('bossIdle');
}

function* charge(A, { backBeats = 3 } = {}) {
  const { boss } = A;
  const start = boss.x;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossCharge');
  boss.contactDamage = 1;
  boss.moveTo(A.arenaL + 220, 2);
  yield 2;
  boss.setClip('bossSlam', 1);
  A.F.cam.shake(14, 0.3, A.t);
  A.F.particles.emit('dust', boss.x, A.ground, { count: 16, spread: Math.PI, speedMin: 80, speedMax: 400 });
  yield 1;
  boss.setClip('bossCharge');
  boss.moveTo(start, backBeats);
  yield backBeats;
  boss.setClip('bossIdle');
}

function* saxSwing(A) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  const cone = make.cone({
    x: boss.x, y: A.ground - 200, angle: A.dirToPlayer() < 0 ? Math.PI : 0, spread: 0.55, length: 760,
    telegraph: A.beatLen, duration: A.beatLen * 0.5, color: BURG,
    follow: () => ({ x: boss.x, y: A.ground - 200 }),
  });
  spawn(cone);
  yield 1;
  boss.setClip('bossSlam', 1);
  yield 1.5;
}

function* noteRain(A, { count = 6 } = {}) {
  const { make, spawn, rng } = A;
  A.boss.setClip('bossSing');
  const gapSlot = rng.int(0, count - 1);
  const span = A.arenaR - A.arenaL;
  for (let i = 0; i < count; i++) {
    if (i === gapSlot) continue;
    const x = A.arenaL + span * ((i + 0.5) / count) + rng.range(-40, 40);
    spawn(make.projectile({ x, y: -80, vx: 0, vy: 380, gravity: 300, r: 30, parryable: i % 2 === 1, color: GOLD, life: 5 }));
  }
  yield 2;
  A.boss.setClip('bossIdle');
}

/* ---- definition ---- */

export default {
  id: 'axeman',
  bpm: 100,
  maxHp: 1200,
  x: 1450,
  rig: { height: 470, scale: 1.25, bulk: 1.5, hat: false, instrument: { w: 220, h: 90, pivot: [0.15, 0.5], x: 10, y: 10, rot: -0.3 } },
  hurt: { w: 280, h: 560 },
  taunt: 'boss.axeman.taunt',
  phases: [
    {
      until: 0.66,
      attacks: [
        { name: 'slam', weight: 3, cooldown: 1, run: (A) => slam(A) },
        { name: 'saxArc', weight: 3, cooldown: 1, run: (A) => saxArc(A, { count: 3 }) },
        { name: 'charge', weight: 2, cooldown: 2, run: (A) => charge(A) },
      ],
    },
    {
      until: 0.33,
      attacks: [
        { name: 'doubleSlam', weight: 3, cooldown: 1, run: (A) => slam(A, { count: 2, speed: 700 }) },
        { name: 'saxArc5', weight: 3, cooldown: 1, run: (A) => saxArc(A, { count: 5, gap: 0.5 }) },
        { name: 'saxSwing', weight: 3, cooldown: 1, run: (A) => saxSwing(A) },
        { name: 'charge', weight: 2, cooldown: 2, run: (A) => charge(A, { backBeats: 2 }) },
      ],
    },
    {
      until: 0,
      attacks: [
        { name: 'tripleSlam', weight: 3, cooldown: 1, run: (A) => slam(A, { count: 3, speed: 780, height: 120 }) },
        { name: 'noteRain', weight: 3, cooldown: 1, run: (A) => noteRain(A, { count: 7 }) },
        { name: 'saxSwing', weight: 2, cooldown: 1, run: (A) => saxSwing(A) },
        { name: 'saxArc5', weight: 2, cooldown: 0.5, run: (A) => saxArc(A, { count: 5, gap: 0.5, parryEvery: 3 }) },
        { name: 'charge', weight: 2, cooldown: 1, run: (A) => charge(A, { backBeats: 2 }) },
      ],
    },
  ],
};
