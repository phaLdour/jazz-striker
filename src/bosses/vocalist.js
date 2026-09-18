/**
 * VOCALIST — glamorous diva, long gown, huge expressive mouth, chrome mic.
 * Grand theatre stage. Signature: the GIANT MOUTH travels along the ground
 * with a glowing pass-through window; scream cones; note swarm. BPM 116.
 */
import { BURG, GOLD, PINK } from '../engine/attacks.js';

const ROSE = '#C97B84';

function* mouth(A, { beats = 8, speed = 260, cycleBeats = 2, openStart = 0.45, openEnd = 0.95 } = {}) {
  const { boss, make, spawn } = A;
  boss.setClip('bossSing');
  A.F.cam.shake(6, 0.3, A.t);
  const dir = A.dirToPlayer();
  spawn(make.travelingMouth({
    x: boss.x + dir * 260, dir, speed, cycleBeats, openStart, openEnd,
    life: beats * A.beatLen, color: BURG,
  }));
  yield beats;
  boss.setClip('bossIdle');
}

function* scream(A, { count = 1, high = false } = {}) {
  const { boss, make, spawn } = A;
  for (let i = 0; i < count; i++) {
    boss.setClip('bossWindup');
    const hp = () => { const p = boss.headPos(); return { x: p.x, y: p.y - 30 }; };
    const dir = A.dirToPlayer();
    const lift = (high && i % 2 === 0) ? -0.28 : 0.12;
    spawn(make.cone({
      x: hp().x, y: hp().y, angle: (dir < 0 ? Math.PI : 0) + (dir < 0 ? -lift : lift), spread: 0.42, length: 1100,
      telegraph: A.beatLen, duration: A.beatLen, color: ROSE, follow: hp,
    }));
    yield 1;
    boss.setClip('bossSing', 1);
    yield 1;
  }
  yield 0.5;
}

function* swarm(A, { count = 8, speed = 520, parryEvery = 3, amp = 120 } = {}) {
  const { boss, make, spawn, rng } = A;
  boss.setClip('bossSing');
  const dir = A.dirToPlayer();
  const baseY = A.ground - 140 - rng.range(0, 160);
  for (let i = 0; i < count; i++) {
    const from = boss.headPos();
    spawn(make.projectile({ x: from.x, y: baseY, vx: dir * speed, vy: 0, r: 20, parryable: i % parryEvery === parryEvery - 1, wave: amp, waveFreq: 6, color: GOLD, life: 4 }));
    A.F.particles.emit('note', from.x, from.y, { count: 1, pink: i % parryEvery === parryEvery - 1 });
    yield 0.25;
  }
  yield 1.5;
  boss.setClip('bossIdle');
}

function* spotlight(A, { count = 2, gapBeats = 1 } = {}) {
  const { boss, make, spawn, rng, player } = A;
  boss.setClip('bossSing');
  for (let i = 0; i < count; i++) {
    const x = i % 2 === 0 ? player.x : rng.range(A.arenaL + 100, A.arenaR - 100);
    spawn(make.verticalBolt({ x, telegraph: A.beatLen * 1.5, strike: A.beatLen * 0.5, width: 140, color: '#FFE9A0', style: 'spotlight' }));
    yield gapBeats;
  }
  yield 2;
  boss.setClip('bossIdle');
}

function* finale(A) {
  const { boss, make, spawn, rng, player } = A;
  boss.setClip('bossSing');
  const span = A.arenaR - A.arenaL;
  const dir = rng.sign();
  for (let i = 0; i < 6; i++) {
    const k = dir > 0 ? i / 5 : 1 - i / 5;
    spawn(make.verticalBolt({ x: A.arenaL + span * k, telegraph: A.beatLen, strike: A.beatLen * 0.4, width: 150, color: '#FFE9A0', style: 'spotlight' }));
    if (i % 3 === 1) {
      const from = boss.headPos();
      spawn(make.projectile({ x: from.x, y: A.ground - 180, vx: A.dirToPlayer() * 560, vy: 0, r: 20, parryable: true, wave: 80, waveFreq: 7, color: GOLD, life: 4 }));
    }
    yield 0.5;
  }
  yield 1;
  yield* scream(A, { count: 1 });
}

export default {
  id: 'vocalist',
  bpm: 116,
  maxHp: 1700,
  x: 1480,
  rig: { height: 520, scale: 1.2, bulk: 0.9, hat: false, proportions: { headW: 140, headH: 150, legUpper: 110, legLower: 100 }, instrument: { w: 60, h: 130, pivot: [0.5, 0.9], x: 0, y: 0, rot: -0.3 } },
  hurt: { w: 220, h: 560 },
  taunt: 'boss.vocalist.taunt',
  phases: [
    {
      until: 0.66,
      attacks: [
        { name: 'mouth', weight: 3, cooldown: 1, run: (A) => mouth(A, { beats: 8 }) },
        { name: 'scream', weight: 2, cooldown: 1, run: (A) => scream(A) },
        { name: 'swarm', weight: 3, cooldown: 1, run: (A) => swarm(A, { count: 8 }) },
      ],
    },
    {
      until: 0.33,
      attacks: [
        { name: 'mouthFast', weight: 3, cooldown: 1, run: (A) => mouth(A, { beats: 10, speed: 340 }) },
        { name: 'spotlight', weight: 2, cooldown: 1, run: (A) => spotlight(A, { count: 2 }) },
        { name: 'screamDouble', weight: 2, cooldown: 1, run: (A) => scream(A, { count: 2, high: true }) },
        { name: 'swarm12', weight: 3, cooldown: 1, run: (A) => swarm(A, { count: 12, speed: 580 }) },
      ],
    },
    {
      until: 0,
      attacks: [
        { name: 'mouthTight', weight: 3, cooldown: 1, run: (A) => mouth(A, { beats: 12, speed: 360, cycleBeats: 1.5, openStart: 0.5, openEnd: 0.95 }) },
        { name: 'finale', weight: 3, cooldown: 1, run: (A) => finale(A) },
        { name: 'swarm14', weight: 2, cooldown: 0.5, run: (A) => swarm(A, { count: 14, speed: 620, parryEvery: 4, amp: 160 }) },
        { name: 'spotlight3', weight: 2, cooldown: 1, run: (A) => spotlight(A, { count: 3, gapBeats: 0.75 }) },
        { name: 'screamDouble', weight: 2, cooldown: 1, run: (A) => scream(A, { count: 2, high: true }) },
      ],
    },
  ],
};
