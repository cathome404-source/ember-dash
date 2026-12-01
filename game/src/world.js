// world.js — the core rules: move, dash-ignite, heat, lives, waves, boss.
// No DOM, no canvas: the logic runs headless in node for the logic test.
import { FIELD_W, FIELD_H, PLAYER, WISP, HERALD, HEAT, WAVE, COMBO } from './config.js';
import { makeRng } from './random.js';
import { spawnWave, spawnWisp, spawnInterval, updateWisps, updateShards, fireShardRing } from './enemies.js';
import {
  createCombo, addBurn, addGraze, addHeraldKill, addWaveBonus, addLifeBonus,
  breakChain, tickCombo,
} from './combo.js';
import { createEffects, spawnBurst, spawnTrail, floatingText, shake, showBanner, tickEffects } from './effects.js';
import { spawnPowerup, applyPowerup, updatePowerups, maybeDropSpark } from './powerups.js';

export function createWorld(seed, audio) {
  const world = {
    seed: seed === undefined ? 20261201 : seed,
    rng: makeRng(seed === undefined ? 20261201 : seed),
    audio: audio || null,
    time: 0,
    screen: 'title', // title | play | over | paused
    player: {
      x: FIELD_W / 2, y: FIELD_H / 2 + 80,
      vx: 0, vy: 0, radius: PLAYER.radius,
      dirX: 1, dirY: 0,
      dashTimer: 0, dashCooldown: 0, invuln: 0,
      moving: false, lean: 0,
    },
    wisps: [],
    shards: [],
    powerups: [],
    combo: createCombo(),
    fx: createEffects(),
    heat: HEAT.start,
    lives: WAVE.lives,
    wave: 1,
    shield: false,
    herald: null,
    spawnTimer: 0,
    spawnedThisWave: 0,
    toSpawnThisWave: 0,
    burnsThisWave: 0,
    sparkDroppedThisWave: false,
    tutorial: false,
    tutorialGrace: false,
    firstBurnDone: false,
    waveBannerTimer: 0,
    hintTimer: 0,
    gameOverReason: '',
    best: 0,
    paused: false,
  };
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed, world.audio);
  fresh.best = world.best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = 'play';
  spawnWave(world, 1);
  showBanner(world.fx, 'WAVE 1', 'DASH THROUGH THE WISPS TO BURN THEM', 2.2);
  if (world.audio) world.audio.startMusic();
}

export function startDash(world, dirX, dirY) {
  const p = world.player;
  if (p.dashCooldown > 0 || p.dashTimer > 0) return false;
  p.dashTimer = PLAYER.dashTime;
  p.dashCooldown = PLAYER.dashCooldown;
  p.dirX = dirX;
  p.dirY = dirY;
  if (world.audio) world.audio.dashWhoosh();
  return true;
}

function knockPlayerAway(world, fromX, fromY, distance) {
  const p = world.player;
  let dx = p.x - fromX;
  let dy = p.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  p.x = Math.max(p.radius, Math.min(FIELD_W - p.radius, p.x + dx * distance));
  p.y = Math.max(p.radius, Math.min(FIELD_H - p.radius, p.y + dy * distance));
  p.vx = dx * 420;
  p.vy = dy * 420;
}

function burnWisp(world, wisp, index) {
  const result = addBurn(world.combo, wisp.x, wisp.y);
  world.heat = Math.min(100, world.heat + HEAT.burnGain);
  world.burnsThisWave += 1;
  world.firstBurnDone = true;
  world.wisps.splice(index, 1);
  spawnBurst(world.fx, wisp.x, wisp.y, '#FF6B1A', 26, 300);
  spawnBurst(world.fx, wisp.x, wisp.y, '#FFD23F', 14, 180);
  floatingText(world.fx, wisp.x, wisp.y - 30, `+${result.points}`, '#FFD23F', false);
  if (result.chain >= 2) {
    floatingText(world.fx, wisp.x, wisp.y - 62, `CHAIN x${result.multiplier}!`, '#FF9E2C', true);
  }
  world.fx.hitStop = 0.06;
  if (world.audio) world.audio.burnPop(result.chain);
  maybeDropSpark(world);
  return result;
}

function burnHeraldHit(world, herald) {
  // Anti-ramming: every hit freezes the boss, fires a radial ice burst at
  // once, and throws the player far back with a real dash cooldown.
  herald.hits += 1;
  herald.freezeTimer = HERALD.freezeAfterHit;
  fireShardRing(world, herald, HERALD.shardBaseCount + Math.min(4, herald.hits));
  knockPlayerAway(world, herald.x, herald.y, HERALD.knockback);
  world.player.dashCooldown = Math.max(world.player.dashCooldown, 0.8);
  world.player.dashTimer = 0;
  spawnBurst(world.fx, herald.x, herald.y, '#BDEFFF', 30, 260);
  shake(world.fx, 0.25, 7);
  if (world.audio) world.audio.bossHit();
  floatingText(world.fx, herald.x, herald.y - 80, `HERALD ${herald.hits}/${HERALD.hitsToBreak}`, '#BDEFFF', true);
  if (herald.hits >= HERALD.hitsToBreak) {
    const pts = addHeraldKill(world.combo);
    world.wisps = world.wisps.filter((w) => w !== herald);
    world.herald = null;
    spawnBurst(world.fx, herald.x, herald.y, '#FFD23F', 46, 380);
    spawnBurst(world.fx, herald.x, herald.y, '#7FE7FF', 30, 300);
    floatingText(world.fx, herald.x, herald.y, `+${pts}  HERALD SHATTERED!`, '#FFD23F', true);
    // The boss shatters into 4 small wisps.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      world.wisps.push({
        kind: 'wisp', type: 'mini',
        x: herald.x + Math.cos(a) * 70, y: herald.y + Math.sin(a) * 70,
        radius: WISP.miniRadius, speed: 150, vx: 0, vy: 0,
        zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0,
        grazed: false, pulse: i, spawnArrow: 0,
      });
    }
    if (world.audio) world.audio.waveClear();
  }
}

function loseLife(world, sourceX, sourceY, reason) {
  const p = world.player;
  if (p.invuln > 0) return false;
  if (world.shield) {
    world.shield = false;
    p.invuln = 1.5;
    knockPlayerAway(world, sourceX, sourceY, 120);
    floatingText(world.fx, p.x, p.y - 50, 'SHIELD HELD!', '#7FE7FF', true);
    shake(world.fx, 0.2, 5);
    if (world.audio) world.audio.hitThud();
    return false;
  }
  // Wave-1 tutorial grace: the very first touch before any burn only bounces.
  if (world.tutorialGrace && !world.firstBurnDone) {
    world.tutorialGrace = false;
    p.invuln = 1.0;
    knockPlayerAway(world, sourceX, sourceY, 130);
    floatingText(world.fx, p.x, p.y - 50, 'DASH TO BURN!', '#FFD23F', true);
    shake(world.fx, 0.15, 4);
    return false;
  }
  world.lives -= 1;
  breakChain(world.combo);
  p.invuln = PLAYER.invulnAfterHit;
  world.fx.flashRed = 1;
  shake(world.fx, 0.4, 10);
  spawnBurst(world.fx, p.x, p.y, '#FF3B30', 22, 260);
  if (world.audio) world.audio.hitThud();
  floatingText(world.fx, p.x, p.y - 50, reason === 'cold' ? 'THE EMBER FADES...' : 'HIT!', '#FF3B30', true);
  if (world.lives <= 0) {
    endGame(world, reason === 'cold' ? 'cold' : 'frozen');
  }
  return true;
}

function endGame(world, reason) {
  world.screen = 'over';
  world.gameOverReason = reason;
  // Transient effects never tick on the 'over' screen (stepWorld only
  // runs in 'play'), so anything alive at death would freeze forever
  // over the game-over panel. Clear them: the panel itself shows the
  // death line, and the death burst must not leave frozen red dots.
  world.fx.texts.length = 0;
  world.fx.particles.length = 0;
  world.fx.trails.length = 0;
  addLifeBonus(world.combo, Math.max(0, world.lives));
  const finalScore = world.combo.score;
  if (finalScore > world.best) world.best = finalScore;
  if (world.audio) {
    world.audio.stopMusic();
    world.audio.gameOverSting();
  }
}

function checkWaveClear(world) {
  if (world.screen !== 'play') return;
  if (world.spawnedThisWave < world.toSpawnThisWave) return;
  if (world.wisps.length > 0) return;
  // Wave cleared: bonus, then the next wave (boss every 5th).
  const bonus = addWaveBonus(world.combo, world.wave);
  floatingText(world.fx, FIELD_W / 2, 200, `WAVE ${world.wave} CLEAR  +${bonus}`, '#FFD23F', true);
  if (world.wave % 3 === 0) {
    spawnPowerup(world, world.rng.pick(['shield', 'overburn']));
  }
  if (world.audio) world.audio.waveClear();
  spawnWave(world, world.wave + 1);
  showBanner(world.fx, `WAVE ${world.wave}`, world.wave % 5 === 0 ? 'THE FROST HERALD AWAKENS' : '', 1.8);
}

export function stepWorld(world, input, dt) {
  if (world.screen !== 'play') return;
  if (world.fx.hitStop > 0) {
    world.fx.hitStop -= dt;
    return; // hit-stop freezes the world for a beat
  }
  world.time += dt;
  const p = world.player;
  const st = input.poll(p.x, p.y);

  if (input.consumeDash()) startDash(world, st.dashDirX, st.dashDirY);

  // Movement: dash overrides steering while it lasts.
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    const dashSpeed = PLAYER.dashDistance / PLAYER.dashTime;
    p.vx = p.dirX * dashSpeed;
    p.vy = p.dirY * dashSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    spawnTrail(world.fx, p.x, p.y, p.dirX, p.dirY);
    p.moving = true;
  } else {
    const mag = st.moveMag === undefined ? 1 : st.moveMag;
    p.vx = st.moveX * PLAYER.speed * mag;
    p.vy = st.moveY * PLAYER.speed * mag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.moving = Math.hypot(p.vx, p.vy) > 20;
    if (p.moving) {
      p.dirX = st.moveX;
      p.dirY = st.moveY;
      p.lean = Math.max(-0.35, Math.min(0.35, st.moveX * 0.35));
    } else {
      p.lean *= 0.9;
    }
  }
  p.x = Math.max(p.radius, Math.min(FIELD_W - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(FIELD_H - p.radius, p.y));
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  // Heat: the ember cools on its own. Burning keeps it alive.
  const drain = world.wave === 1
    ? HEAT.drainWave1
    : HEAT.drainBase + (world.wave - 1) * HEAT.drainPerWave;
  world.heat -= drain * dt;
  if (world.heat <= 0) {
    world.heat = 0;
    loseLife(world, p.x, p.y - 100, 'cold');
    if (world.screen === 'over') return;
    world.heat = 40; // cold snap costs a life, not the run — unless it was the last
    if (world.lives <= 0) return;
  }

  // Spawning.
  if (world.spawnTimer > 0) world.spawnTimer -= dt;
  if (world.spawnTimer <= 0 && world.spawnedThisWave < world.toSpawnThisWave
    && world.wisps.length < WAVE.maxAlive) {
    const w = spawnWisp(world);
    if (world.tutorial && world.spawnedThisWave === 1) w.speed *= 0.55; // first wisp: slow
    // First wisp of wave 1 gets a long pause after it so the hint can be read.
    world.spawnTimer = world.wave === 1 && world.spawnedThisWave === 1
      ? 2.2
      : spawnInterval(world.wave);
    if (world.wave >= 3 && world.spawnedThisWave % 4 === 0 && world.wisps.length < WAVE.maxAlive - 1) {
      spawnWisp(world); // paired spawns from wave 3 force a choice of dash direction
    }
  }

  tickCombo(world.combo, dt);
  updateWisps(world, dt);
  updateShards(world, dt);
  updatePowerups(world, dt);
  tickEffects(world.fx, dt);
  if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;
  if (world.tutorial && !world.firstBurnDone) world.hintTimer += dt;

  // Collisions: dash burns, touch without dash hurts, near-miss grazes.
  const dashing = p.dashTimer > 0;
  for (let i = world.wisps.length - 1; i >= 0; i--) {
    const w = world.wisps[i];
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    const touch = p.radius * 0.82 + w.radius * 0.9;
    if (d < touch) {
      if (dashing) {
        if (w.kind === 'herald') {
          if (w.freezeTimer <= 0) burnHeraldHit(world, w);
        } else {
          burnWisp(world, w, i);
        }
        continue;
      }
      if (p.invuln <= 0) {
        loseLife(world, w.x, w.y, 'touch');
        if (world.screen !== 'play') return;
      }
    } else if (d < touch + WISP.grazeDistance && !w.grazed && !dashing) {
      w.grazed = true;
      addGraze(world.combo);
      world.heat = Math.min(100, world.heat + HEAT.grazeGain);
      floatingText(world.fx, p.x, p.y - 46, '+25 GRAZE', '#7FE7FF', false);
      if (world.audio) world.audio.grazeTick();
    } else if (d > touch + 90) {
      w.grazed = false;
    }
  }
  // Ice shards: touch always hurts (dash does not burn shards — dodge them).
  for (const s of world.shards) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < p.radius * 0.8 + s.radius && p.invuln <= 0 && p.dashTimer <= 0) {
      loseLife(world, s.x, s.y, 'shard');
      if (world.screen !== 'play') return;
      break;
    }
  }
  // Power-up pickup.
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const pu = world.powerups[i];
    const d = Math.hypot(pu.x - p.x, pu.y - p.y);
    if (d < p.radius + pu.radius + 6) {
      const res = applyPowerup(world, pu);
      floatingText(world.fx, pu.x, pu.y - 34, res.text, res.color, true);
      if (world.audio) world.audio.pickupChime();
      world.powerups.splice(i, 1);
    }
  }

  checkWaveClear(world);
}

// Re-exports used by the logic test and main.js.
export { showBanner };
