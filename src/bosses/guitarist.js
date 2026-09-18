/**
 * GUITARIST — slick, thin, hollow-body electric guitar. Rooftop radio tower,
 * lightning storm. Signature: lightning riffs (vertical bolts on the beat),
 * string-shot bullets, amp feedback rings. BPM 128.
 */
import { TEAL, PINK } from '../engine/attacks.js';

const BOLT = '#9FD8FF';

function* riff(A, { count = 4, telegraphBeats = 1, trackEvery = 2 } = {}) {
  const { boss, make, spawn, rng, player } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const x = (i % trackEvery === 0) ? player.x : rng.range(A.arenaL + 80, A.arenaR - 80);
    spawn(make.verticalBolt({ x, telegraph: telegraphBeats * A.beatLen, strike: A.beatLen * 0.3, width: 100, color: BOLT }));
    A.F.particles.emit('spark', boss.instrumentPos().x, boss.instrumentPos().y, { count: 4, color: BOLT });
    yield 1;
  }
  yield telegraphBeats;
  boss.setClip('bossIdle');
}

function* stringShot(A, { count = 3, speed = 820, lanes = [60, 200] } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const from = boss.instrumentPos();
    const laneY = A.ground - lanes[i % lanes.length];
    const dir = A.dirToPlayer();
    spawn(make.projectile({ x: from.x, y: laneY, vx: dir * speed, vy: 0, r: 22, kind: 'bullet', parryable: i % 2 === 1, color: TEAL, life: 4 }));
    yield 0.5;
  }
  yield 1;
  boss.setClip('bossIdle');
}

function* feedback(A, { count = 1, parryable = true, speed = 520 } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossWindup');
  yield 1;
  boss.setClip('bossSlam', 1);
  for (let i = 0; i < count; i++) {
    A.F.cam.shake(8, 0.2, A.t);
    spawn(make.ring({
      x: boss.x, y: A.ground - 220, speed, thickness: 36, parryable, color: TEAL,
      gapAngle: parryable ? null : (A.dirToPlayer() < 0 ? Math.PI : 0), gapWidth: 0.32,
    }));
    yield 1;
  }
  yield 1;
}

function* chordStorm(A, { columns = 5 } = {}) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossSing');
  const gap = rng.int(0, columns - 1);
  const span = A.arenaR - A.arenaL;
  for (let i = 0; i < columns; i++) {
    if (i === gap) continue;
    const x = A.arenaL + span * ((i + 0.5) / columns);
    spawn(make.verticalBolt({ x, telegraph: A.beatLen * 2, strike: A.beatLen * 0.35, width: span / columns - 30, color: BOLT }));
  }
  yield 3;
  boss.setClip('bossIdle');
}

function* lightningWall(A) {
  const { boss, make, spawn } = A;
  boss.setClip('bossSing');
  const dir = A.rng.sign();
  const n = 8;
  const span = A.arenaR - A.arenaL;
  for (let i = 0; i < n; i++) {
    const k = dir > 0 ? i / (n - 1) : 1 - i / (n - 1);
    const x = A.arenaL + span * k;
    spawn(make.verticalBolt({ x, telegraph: A.beatLen * 1, strike: A.beatLen * 0.3, width: 110, color: BOLT }));
    yield 0.5;
  }
  yield 1.5;
  boss.setClip('bossIdle');
}

export default {
  id: 'guitarist',
  bpm: 128,
  maxHp: 1300,
  x: 1480,
  rig: { height: 480, scale: 1.1, bulk: 0.85, hat: false, instrument: { w: 240, h: 90, pivot: [0.2, 0.5], x: 0, y: 20, rot: -0.5 } },
  hurt: { w: 200, h: 520 },
  taunt: 'boss.guitarist.taunt',
  phases: [
    {
      until: 0.66,
      attacks: [
        { name: 'riff', weight: 3, cooldown: 1, run: (A) => riff(A, { count: 4 }) },
        { name: 'stringShot', weight: 3, cooldown: 1, run: (A) => stringShot(A, { count: 3 }) },
        { name: 'feedback', weight: 2, cooldown: 1, run: (A) => feedback(A, { parryable: true }) },
      ],
    },
    {
      until: 0.33,
      attacks: [
        { name: 'riff6', weight: 3, cooldown: 1, run: (A) => riff(A, { count: 6, telegraphBeats: 0.75 }) },
        { name: 'chordStorm', weight: 3, cooldown: 1, run: (A) => chordStorm(A, { columns: 5 }) },
        { name: 'stringShot5', weight: 2, cooldown: 1, run: (A) => stringShot(A, { count: 5, speed: 900 }) },
        { name: 'feedback', weight: 2, cooldown: 1, run: (A) => feedback(A, { parryable: false }) },
      ],
    },
    {
      until: 0,
      attacks: [
        { name: 'lightningWall', weight: 3, cooldown: 1, run: (A) => lightningWall(A) },
        { name: 'chordStorm6', weight: 3, cooldown: 1, run: (A) => chordStorm(A, { columns: 6 }) },
        { name: 'riffFast', weight: 2, cooldown: 0.5, run: (A) => riff(A, { count: 6, telegraphBeats: 0.5, trackEvery: 1 }) },
        { name: 'feedback2', weight: 2, cooldown: 1, run: (A) => feedback(A, { count: 2, parryable: false, speed: 600 }) },
        { name: 'stringShot5', weight: 2, cooldown: 0.5, run: (A) => stringShot(A, { count: 5, speed: 980, lanes: [60, 200, 340] }) },
      ],
    },
  ],
};
