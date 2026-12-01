// enemies.js — spawner, wave patterns and the Frost Herald boss.
// Wisp types read differently at a glance: normal (round cyan), zig-zag
// (pale diamond), chaser (bigger, horned, deep blue with orange eyes).
import { FIELD_W, FIELD_H, WISP, HERALD, WAVE } from './config.js';

export function waveWispCount(wave) {
  return WAVE.wispsPerWaveBase + (wave - 1) * WAVE.wispsPerWaveStep;
}

export function spawnInterval(wave) {
  return Math.max(
    WAVE.spawnIntervalMin,
    WAVE.spawnIntervalBase - (wave - 1) * WAVE.spawnIntervalStep,
  );
}

// Spawn at an arena edge, away from the player, with a telegraph arrow.
export function edgeSpawn(world, rng) {
  const m = 46;
  const side = rng.int(0, 3);
  let x;
  let y;
  if (side === 0) { x = rng.range(m, FIELD_W - m); y = m; }
  else if (side === 1) { x = rng.range(m, FIELD_W - m); y = FIELD_H - m; }
  else if (side === 2) { x = m; y = rng.range(m, FIELD_H - m); }
  else { x = FIELD_W - m; y = rng.range(m, FIELD_H - m); }
  // Never spawn on top of the player.
  const dx = x - world.player.x;
  const dy = y - world.player.y;
  if (Math.hypot(dx, dy) < 260) {
    x = FIELD_W - x;
    y = FIELD_H - y;
  }
  return { x, y };
}

export function pickWispType(wave, rng, index) {
  if (wave >= 6 && index % 4 === 3) return 'chaser';
  if (wave >= 3 && index % 3 === 2) return 'zigzag';
  if (wave >= 4 && rng.next() < 0.22) return 'zigzag';
  return 'normal';
}

export function spawnWisp(world, type) {
  const rng = world.rng;
  const p = edgeSpawn(world, rng);
  const speed = Math.min(
    WISP.maxSpeed,
    WISP.baseSpeed + (world.wave - 1) * WISP.speedPerWave,
  );
  const wisp = {
    kind: 'wisp',
    type: type || pickWispType(world.wave, rng, world.spawnedThisWave),
    x: p.x,
    y: p.y,
    radius: WISP.radius,
    speed: type === 'chaser' ? WISP.chaserSpeed : type === 'zigzag' ? WISP.zigzagSpeed : speed,
    vx: 0,
    vy: 0,
    zigPhase: rng.range(0, Math.PI * 2),
    telegraph: 0,
    lunging: false,
    lungeTimer: 0,
    grazed: false,
    pulse: rng.range(0, Math.PI * 2),
    spawnArrow: 0.5, // seconds the edge arrow shows before the wisp moves in
  };
  world.wisps.push(wisp);
  world.spawnedThisWave += 1;
  return wisp;
}

export function spawnHerald(world) {
  const herald = {
    kind: 'herald',
    type: 'herald',
    x: FIELD_W / 2,
    y: 200,
    radius: HERALD.radius,
    hits: 0,
    freezeTimer: 0,
    fireTimer: 2.2,
    vx: 0,
    vy: 0,
    pulse: 0,
  };
  world.herald = herald;
  world.wisps.push(herald);
  return herald;
}

// Start a wave: reset counters, queue spawns, drop the boss on wave 5/10/15...
export function spawnWave(world, wave) {
  world.wave = wave;
  world.spawnedThisWave = 0;
  world.toSpawnThisWave = waveWispCount(wave);
  world.burnsThisWave = 0;
  world.sparkDroppedThisWave = false;
  world.spawnTimer = wave === 1 ? 1.4 : 0.9; // breathing room before the first wisp
  world.waveBannerTimer = 1.8;
  if (wave % 5 === 0) {
    spawnHerald(world);
    if (world.audio) world.audio.bossHorn();
  }
  // Wave 1 is a tutorial beat: the first wisp comes alone, far away, slow.
  if (wave === 1) {
    world.tutorial = true;
    world.toSpawnThisWave = 3;
  }
}

function steerToward(w, tx, ty, speed, dt) {
  const dx = tx - w.x;
  const dy = ty - w.y;
  const d = Math.hypot(dx, dy) || 1;
  w.vx = (dx / d) * speed;
  w.vy = (dy / d) * speed;
  w.x += w.vx * dt;
  w.y += w.vy * dt;
}

export function updateWisps(world, dt) {
  const p = world.player;
  for (const w of world.wisps) {
    w.pulse += dt * 3;
    if (w.spawnArrow > 0) {
      w.spawnArrow -= dt;
      continue; // still telegraphed at the edge; not moving yet
    }
    if (w.kind === 'herald') {
      updateHerald(world, w, dt);
      continue;
    }
    if (w.type === 'zigzag') {
      // Sine weave across the chase line.
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      const weave = Math.sin(w.zigPhase) * 90;
      w.zigPhase += dt * 5;
      w.x += (nx * w.speed + -ny * weave) * dt;
      w.y += (ny * w.speed + nx * weave) * dt;
    } else if (w.type === 'chaser') {
      // Locks on for 1 second, then holds its line — readable, dodgeable.
      if (w.telegraph > 0) {
        w.telegraph -= dt;
        if (w.telegraph <= 0) {
          w.lunging = true;
          w.lungeTimer = 0.7;
          if (world.audio) world.audio.telegraphBeep();
        }
      } else if (w.lunging) {
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.lungeTimer -= dt;
        if (w.lungeTimer <= 0) {
          w.lunging = false;
          w.telegraph = 1.1;
        }
      } else {
        steerToward(w, p.x, p.y, w.speed * 0.55, dt);
        w.telegraph = 0.9;
      }
    } else {
      steerToward(w, p.x, p.y, w.speed, dt);
    }
    // Keep wisps inside the arena.
    w.x = Math.max(w.radius, Math.min(FIELD_W - w.radius, w.x));
    w.y = Math.max(w.radius, Math.min(FIELD_H - w.radius, w.y));
  }
}

function updateHerald(world, h, dt) {
  const p = world.player;
  if (h.freezeTimer > 0) {
    h.freezeTimer -= dt;
    return; // frozen solid after a hit — the anti-ramming window
  }
  // Slow drift toward the player, never fast enough to corner them.
  steerToward(h, p.x, p.y, HERALD.moveSpeed + world.wave * 2, dt);
  h.fireTimer -= dt;
  if (h.fireTimer <= 0) {
    fireShardRing(world, h, 6 + Math.min(4, h.hits));
    h.fireTimer = 2.4 - Math.min(0.8, h.hits * 0.15);
  }
  h.x = Math.max(h.radius, Math.min(FIELD_W - h.radius, h.x));
  h.y = Math.max(h.radius, Math.min(FIELD_H - h.radius, h.y));
}

// A radial burst of ice shards. Shards are fast, small, and deadly on touch;
// they quicken slightly with the wave so later boss fights stay dangerous.
export function fireShardRing(world, h, count) {
  const speed = Math.min(360, (h.hits >= 3 ? HERALD.shardSpeedLate : HERALD.shardSpeed) + world.wave * 4);
  const offset = world.rng.angle();
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * Math.PI * 2;
    world.shards.push({
      x: h.x + Math.cos(a) * (h.radius + 8),
      y: h.y + Math.sin(a) * (h.radius + 8),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: 10,
      life: 3.2,
    });
  }
}

export function updateShards(world, dt) {
  for (const s of world.shards) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  world.shards = world.shards.filter(
    (s) => s.life > 0 && s.x > -20 && s.x < FIELD_W + 20 && s.y > -20 && s.y < FIELD_H + 20,
  );
}
