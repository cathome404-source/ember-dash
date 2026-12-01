// shots.js — deterministic ?shot= scenes for the four screenshots.
// Each scene is built from a fixed seed and staged positions, then frozen:
// the same URL always renders the same frame.
import { WISP } from './config.js';
import { createWorld } from './world.js';
import { spawnBurst, floatingText } from './effects.js';

export function buildShotWorld(kind) {
  const world = createWorld(20261201, null);
  world.screen = 'play';
  world.time = 12.5; // fixed clock so flame phases never vary
  world.frozen = true;
  world.best = 12800;

  if (kind === 'title') {
    world.screen = 'title';
    world.time = 4.2;
    return world;
  }

  if (kind === 'gameover') {
    world.screen = 'over';
    world.gameOverReason = 'frozen';
    world.combo.score = 8650;
    world.best = 12800;
    world.wave = 7;
    world.combo.bestChain = 6;
    world.lives = 0;
    world.wisps = [
      { kind: 'wisp', type: 'normal', x: 220, y: 130, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0.5, spawnArrow: 0 },
      { kind: 'wisp', type: 'chaser', x: 1060, y: 590, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 1.2, spawnArrow: 0 },
    ];
    return world;
  }

  if (kind === 'boss') {
    world.wave = 5;
    world.combo.score = 7420;
    world.combo.chain = 3;
    world.combo.multiplier = 3;
    world.combo.chainTimer = 1.4;
    world.combo.overburn = true;
    world.combo.overburnTimer = 7;
    world.lives = 2;
    world.heat = 82;
    world.player.x = 640;
    world.player.y = 520;
    world.player.dashTimer = 0.1;
    world.player.dirX = 0;
    world.player.dirY = -1;
    world.herald = {
      kind: 'herald', type: 'herald', x: 640, y: 300, radius: 60,
      hits: 2, freezeTimer: 0, fireTimer: 1, vx: 0, vy: 0, pulse: 0.8,
    };
    world.wisps = [world.herald];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      world.shards.push({
        x: 640 + Math.cos(a) * 170, y: 300 + Math.sin(a) * 170,
        vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, radius: 10, life: 2,
      });
    }
    world.wisps.push(
      { kind: 'wisp', type: 'zigzag', x: 300, y: 180, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 1, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0.3, spawnArrow: 0 },
      { kind: 'wisp', type: 'chaser', x: 980, y: 200, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 2.1, spawnArrow: 0 },
    );
    // No wave banner on the boss shot: it would cover the Herald's face.
    spawnBurst(world.fx, 640, 300, '#BDEFFF', 18, 220);
    return world;
  }

  // cover: mid-play wave 3, ember mid-dash burning three wisps, CHAIN x4.
  world.wave = 3;
  world.combo.score = 2450;
  world.combo.chain = 4;
  world.combo.multiplier = 4;
  world.combo.chainTimer = 1.5;
  world.lives = 3;
  world.heat = 74;
  world.player.x = 640;
  world.player.y = 380;
  world.player.dashTimer = 0.12;
  world.player.dirX = 0.7;
  world.player.dirY = -0.7;
  world.player.moving = true;
  for (let i = 0; i < 5; i++) {
    world.fx.trails.push({ x: 640 - i * 22, y: 380 + i * 22, dirX: 0.7, dirY: -0.7, life: 0.24 - i * 0.03, maxLife: 0.28 });
  }
  const burning = [
    { type: 'normal', x: 700, y: 320 },
    { type: 'zigzag', x: 580, y: 300 },
    { type: 'chaser', x: 740, y: 440 },
  ];
  for (const b of burning) {
    spawnBurst(world.fx, b.x, b.y, '#FF6B1A', 24, 320);
    spawnBurst(world.fx, b.x, b.y, '#FFD23F', 12, 200);
    spawnBurst(world.fx, b.x, b.y, '#7FE7FF', 8, 160);
    // A few big slow embers so the explosion reads at judge size, not just dots.
    // Scattered by the seeded RNG — never a neat ring.
    for (let i = 0; i < 6; i++) {
      const a = world.rng.angle();
      const rr = world.rng.range(16, 40);
      world.fx.particles.push({
        x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr,
        vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
        life: 0.8, maxLife: 0.9, size: world.rng.range(9, 16), color: '#FF9E2C',
      });
    }
  }
  floatingText(world.fx, 700, 260, '+400', '#FFD23F', false);
  floatingText(world.fx, 640, 200, 'CHAIN x4!', '#FF9E2C', true);
  world.wisps = [
    { kind: 'wisp', type: 'normal', x: 420, y: 200, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0.7, spawnArrow: 0 },
    { kind: 'wisp', type: 'zigzag', x: 900, y: 180, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 1.5, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 1.9, spawnArrow: 0 },
    { kind: 'wisp', type: 'chaser', x: 920, y: 520, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 2.6, spawnArrow: 0 },
    { kind: 'wisp', type: 'normal', x: 330, y: 520, radius: WISP.radius, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 1.1, spawnArrow: 0 },
  ];
  world.powerups = [
    { kind: 'spark', x: 1080, y: 420, radius: 26, bob: 0.8, life: 9 },
  ];
  return world;
}
