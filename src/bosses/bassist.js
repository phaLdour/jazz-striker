/**
 * BASSIST — very tall, cool, sunglasses at night, long coat, P-Bass, smoke.
 * Foggy pier. Signature: low-frequency floor waves, slow heavy notes,
 * bass-drop screen shake. BPM 92.
 */
import { TEAL, BURG } from '../engine/attacks.js';

function* floorWave(A, { count = 1, gap = 2, speed = 380, height = 150, fromBothSides = false } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossSlam', 1.5);
  for (let i = 0; i < count; i++) {
    const dir = A.dirToPlayer();
    spawn(make.laneWave({ x: boss.x, dir, speed, height, width: 170, color: TEAL }));
    if (fromBothSides) spawn(make.laneWave({ x: dir < 0 ? A.arenaL - 200 : A.arenaR + 200, dir: -dir, speed: speed * 0.85, height: height * 0.8, width: 150, color: TEAL }));
    A.F.cam.shake(10, 0.25, A.t);
    A.F.particles.emit('smoke', boss.x, A.ground, { count: 6, spread: Math.PI, speedMin: 30, speedMax: 120 });
    yield gap;
  }
  yield 1;
}

function* heavyNote(A, { count = 2, homing = 0.9, speed = 260, parryable = false } = {}) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const from = boss.instrumentPos();
    const dir = A.dirToPlayer();
    spawn(make.projectile({ x: from.x, y: from.y - 40, vx: dir * speed, vy: rng.range(-120, 40), r: 46, kind: 'blob', homing, parryable: parryable && i % 2 === 1, color: BURG, life: 5, spin: 1.5 }));
    A.F.particles.emit('smoke', from.x, from.y, { count: 4 });
    yield 1;
  }
  yield 1;
  boss.setClip('bossIdle');
}

function* bassDrop(A, { debris = 3, speed = 500 } = {}) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossWindup');
  A.F.cam.shake(4, A.beatLen * 2, A.t);
  yield 2;
  boss.setClip('bossSlam', 2);
  A.F.cam.shake(34, 0.6, A.t);
  A.F.postfx.paletteFlash('#2F6F73', 0.5, 0.3, A.t);
  spawn(make.groundSlam({ x: boss.x, speed, height: 150, width: 90, color: TEAL }));
  const span = A.arenaR - A.arenaL;
  for (let i = 0; i < debris; i++) {
    const x = A.arenaL + span * ((i + 0.5 + rng.range(-0.2, 0.2)) / debris);
    spawn(make.projectile({ x, y: -100, vx: 0, vy: 200, gravity: 500, r: 34, kind: 'blob', color: BURG, parryable: i % 2 === 0, life: 5 }));
  }
  yield 3;
}

function* subwoofer(A, { count = 2 } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  yield 1;
  for (let i = 0; i < count; i++) {
    boss.setClip('bossSlam', 1);
    spawn(make.ring({ x: boss.x, y: A.ground - 260, speed: 300, thickness: 56, parryable: true, color: TEAL }));
    A.F.cam.shake(8, 0.3, A.t);
    yield 2;
  }
}

function* tide(A) {
  const { boss, make, spawn } = A;
  boss.setClip('bossSing');
  const dir = A.dirToPlayer();
  const pattern = [150, 90, 170, 90];
  for (let i = 0; i < pattern.length; i++) {
    spawn(make.laneWave({ x: boss.x, dir, speed: 420, height: pattern[i], width: 150, color: TEAL }));
    A.F.cam.shake(6, 0.2, A.t);
    yield 1;
  }
  yield 2;
  boss.setClip('bossIdle');
}

export default {
  id: 'bassist',
  bpm: 92,
  maxHp: 1500,
  x: 1500,
  rig: { height: 500, scale: 1.35, bulk: 0.95, hat: true, proportions: { legUpper: 140, legLower: 130, hipY: 300, torsoH: 230 }, instrument: { w: 300, h: 100, pivot: [0.25, 0.5], x: 0, y: 20, rot: -1.1 } },
  hurt: { w: 220, h: 640 },
  taunt: 'boss.bassist.taunt',
  phases: [
    {
      until: 0.66,
      attacks: [
        { name: 'floorWave', weight: 3, cooldown: 1, run: (A) => floorWave(A) },
        { name: 'heavyNote', weight: 3, cooldown: 1, run: (A) => heavyNote(A, { count: 2 }) },
        { name: 'bassDrop', weight: 2, cooldown: 1, run: (A) => bassDrop(A, { debris: 3 }) },
      ],
    },
    {
      until: 0.33,
      attacks: [
        { name: 'floorWave2', weight: 3, cooldown: 1, run: (A) => floorWave(A, { count: 2, fromBothSides: true }) },
        { name: 'heavyNote3', weight: 3, cooldown: 1, run: (A) => heavyNote(A, { count: 3, parryable: true }) },
        { name: 'subwoofer', weight: 2, cooldown: 1, run: (A) => subwoofer(A) },
        { name: 'bassDrop', weight: 2, cooldown: 1, run: (A) => bassDrop(A, { debris: 4 }) },
      ],
    },
    {
      until: 0,
      attacks: [
        { name: 'tide', weight: 3, cooldown: 1, run: (A) => tide(A) },
        { name: 'bassDropBig', weight: 2, cooldown: 1, run: (A) => bassDrop(A, { debris: 5, speed: 560 }) },
        { name: 'heavyNote4', weight: 2, cooldown: 0.5, run: (A) => heavyNote(A, { count: 4, homing: 1.2, speed: 300, parryable: true }) },
        { name: 'subwoofer3', weight: 2, cooldown: 1, run: (A) => subwoofer(A, { count: 3 }) },
        { name: 'floorWave2', weight: 2, cooldown: 1, run: (A) => floorWave(A, { count: 2, fromBothSides: true, speed: 440 }) },
      ],
    },
  ],
};
