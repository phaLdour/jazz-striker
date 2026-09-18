/**
 * DRUMMER — short, round, hyperactive, four rubber-hose arms, cymbal hat.
 * Underground drum pit, spinning stage. Signature: cymbal discs, rolling
 * drumsticks, shockwave rings on downbeats. BPM 140.
 */
import { GOLD, CREAM, TEAL } from '../engine/attacks.js';

function* cymbal(A, { count = 2, speed = 640, gap = 1 } = {}) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const from = boss.bonePos ? boss.puppet.bonePos(i % 2 ? 'hand_front' : 'hand_back') : boss.headPos();
    const dir = A.dirToPlayer();
    spawn(make.projectile({ x: from.x, y: A.ground - 200 - rng.range(0, 160), vx: dir * speed, vy: 0, r: 34, kind: 'disc', parryable: true, wave: 90, waveFreq: 5, color: GOLD, life: 5 }));
    yield gap;
  }
  yield 1;
  boss.setClip('bossIdle');
}

function* sticks(A, { count = 1, gap = 1, speed = 560, heights = [110] } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossSlam', 1);
  for (let i = 0; i < count; i++) {
    const dir = A.dirToPlayer();
    const h = heights[i % heights.length];
    spawn(make.laneWave({ x: boss.x, y: h > 200 ? A.ground - 240 : null, dir, speed, height: h > 200 ? 90 : h, width: 150, style: 'sticks', color: CREAM }));
    A.F.particles.emit('dust', boss.x, A.ground, { count: 8, spread: Math.PI, speedMin: 80, speedMax: 300 });
    yield gap;
  }
  yield 1;
}

function* downbeatShock(A, { bars = 2, speed = 620, parryable = false } = {}) {
  const { boss, make, spawn, beat } = A;
  boss.setClip('bossWindup');
  // wait for the next downbeat
  const cur = beat.beatIndex;
  const toDown = (4 - (cur % 4)) % 4 || 4;
  yield toDown;
  for (let b = 0; b < bars; b++) {
    boss.setClip('bossSlam', 1);
    A.F.cam.shake(12, 0.2, A.t);
    spawn(make.ring({ x: boss.x, y: A.ground - 160, speed, thickness: 40, parryable, color: TEAL, gapAngle: parryable ? null : (A.dirToPlayer() < 0 ? Math.PI : 0), gapWidth: 0.4 }));
    yield 4;
  }
}

function* stageSpin(A) {
  const { boss } = A;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossJump');
  const target = boss.x > (A.arenaL + A.arenaR) / 2 ? A.arenaL + 260 : A.arenaR - 260;
  boss.moveTo(target, 2, 420);
  A.F.cam.shake(6, 0.6, A.t);
  yield 2;
  boss.setClip('bossSlam', 1);
  A.F.particles.emit('dust', boss.x, A.ground, { count: 20, spread: Math.PI, speedMin: 100, speedMax: 500 });
  yield 1;
}

function* fill(A) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < 6; i++) {
    const dir = A.dirToPlayer();
    const from = boss.headPos();
    spawn(make.projectile({ x: from.x, y: A.ground - 120 - (i % 3) * 120, vx: dir * (600 + i * 40), vy: 0, r: 30, kind: 'disc', parryable: i % 3 === 2, wave: 40, waveFreq: 8, color: GOLD, life: 5 }));
    if (i % 2 === 1) spawn(make.laneWave({ x: boss.x, dir, speed: 620, height: 100, width: 140, style: 'sticks', color: CREAM }));
    yield 0.5;
  }
  yield 1.5;
  boss.setClip('bossIdle');
}

export default {
  id: 'drummer',
  bpm: 140,
  maxHp: 1400,
  x: 1420,
  rig: { height: 380, scale: 1.0, bulk: 1.5, hat: true, extraArms: true, proportions: { legUpper: 80, legLower: 70, hipY: 175, torsoH: 210, torsoW: 200 }, instrument: { w: 120, h: 40, pivot: [0.1, 0.5], x: 0, y: 0, rot: -0.8 } },
  hurt: { w: 300, h: 440 },
  taunt: 'boss.drummer.taunt',
  phases: [
    {
      until: 0.66,
      attacks: [
        { name: 'cymbal', weight: 3, cooldown: 1, run: (A) => cymbal(A, { count: 2 }) },
        { name: 'sticks', weight: 3, cooldown: 1, run: (A) => sticks(A) },
        { name: 'downbeat', weight: 2, cooldown: 1, run: (A) => downbeatShock(A, { bars: 2, parryable: true }) },
      ],
    },
    {
      until: 0.33,
      attacks: [
        { name: 'cymbal4', weight: 3, cooldown: 1, run: (A) => cymbal(A, { count: 4, gap: 0.5 }) },
        { name: 'sticksDouble', weight: 3, cooldown: 1, run: (A) => sticks(A, { count: 2, heights: [110, 260] }) },
        { name: 'stageSpin', weight: 2, cooldown: 1, run: (A) => stageSpin(A) },
        { name: 'downbeat', weight: 2, cooldown: 1, run: (A) => downbeatShock(A, { bars: 2, parryable: false }) },
      ],
    },
    {
      until: 0,
      attacks: [
        { name: 'fill', weight: 3, cooldown: 1, run: (A) => fill(A) },
        { name: 'stageSpin', weight: 2, cooldown: 0.5, run: (A) => stageSpin(A) },
        { name: 'sticksTriple', weight: 3, cooldown: 1, run: (A) => sticks(A, { count: 3, heights: [110, 260, 110], speed: 640 }) },
        { name: 'downbeat3', weight: 2, cooldown: 1, run: (A) => downbeatShock(A, { bars: 3, speed: 720 }) },
        { name: 'cymbal4', weight: 2, cooldown: 0.5, run: (A) => cymbal(A, { count: 4, gap: 0.5, speed: 720 }) },
      ],
    },
  ],
};
