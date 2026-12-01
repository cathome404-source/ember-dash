// powerups.js — Spark (heat full + points, guaranteed every wave),
// Ember Shield (survive one touch), Overburn (10 s of double points).
import { FIELD_W, FIELD_H, COMBO } from './config.js';
import { addSpark } from './combo.js';

export const POWER_KINDS = ['spark', 'shield', 'overburn'];

export function spawnPowerup(world, kind, x, y) {
  const px = x === undefined ? 140 + world.rng.range(0, FIELD_W - 280) : x;
  const py = y === undefined ? 140 + world.rng.range(0, FIELD_H - 280) : y;
  world.powerups.push({
    kind,
    x: px,
    y: py,
    radius: 26,
    bob: world.rng.range(0, Math.PI * 2),
    life: 9, // seconds on the field before fading
  });
}

export function applyPowerup(world, p) {
  const combo = world.combo;
  if (p.kind === 'spark') {
    world.heat = 100;
    addSpark(combo);
    return { text: '+150  HEAT FULL!', color: '#FFC93C' };
  }
  if (p.kind === 'shield') {
    world.shield = true;
    return { text: 'EMBER SHIELD!', color: '#7FE7FF' };
  }
  // overburn
  combo.overburn = true;
  combo.overburnTimer = 10;
  return { text: 'OVERBURN!  x2 POINTS', color: '#FF9E2C' };
}

export function updatePowerups(world, dt) {
  for (const p of world.powerups) {
    p.bob += dt * 3;
    p.life -= dt;
  }
  world.powerups = world.powerups.filter((p) => p.life > 0);
}

// Spark drops from the 5th wisp burned in a wave (guaranteed, one per wave).
export function maybeDropSpark(world) {
  if (world.burnsThisWave === 5 && !world.sparkDroppedThisWave) {
    world.sparkDroppedThisWave = true;
    spawnPowerup(world, 'spark');
  }
}
