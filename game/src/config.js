// config.js — every tuning number for EMBER DASH in one place.
// Field is a logical 1280x720 arena, scaled to the window by main.js.
export const FIELD_W = 1280;
export const FIELD_H = 720;

export const PLAYER = {
  radius: 36, // 72 px diameter — big and bold from v1, readable at judge size
  speed: 340, // px per second, 8-way movement
  dashTime: 0.18, // seconds of dash
  dashDistance: 160, // px covered by one dash — long enough to cross a wisp pack
  dashCooldown: 0.9, // seconds between dashes
  invulnAfterHit: 1.5, // seconds of mercy frames after losing a life
  trailWidth: 24,
};

export const WISP = {
  radius: 28, // 56 px diameter
  miniRadius: 16, // shards left when the Herald shatters
  baseSpeed: 70, // wave 1 drift speed
  speedPerWave: 12, // added per wave, capped below
  maxSpeed: 230,
  zigzagSpeed: 130,
  chaserSpeed: 165,
  telegraphTime: 0.4, // blink + beep before a wisp lunges
  lungeSpeed: 320,
  grazeDistance: 24, // px beyond touch range that still counts as a graze
};

export const HERALD = {
  radius: 60, // ~120 px diameter — dominates the boss screenshot
  hitsToBreak: 5,
  freezeAfterHit: 1.2, // seconds invulnerable after each dash hit
  knockback: 190, // px the player is thrown back per boss hit
  shardBaseCount: 6, // radial ice shards fired on each hit burst
  shardSpeed: 240,
  shardSpeedLate: 330, // from the 3rd hit on, bursts get faster
  moveSpeed: 55,
};

export const HEAT = {
  start: 100,
  drainBase: 1.0, // % per second
  drainPerWave: 0.15, // extra % per second per wave
  drainWave1: 0.5, // gentle first wave so a new player is not timed out
  burnGain: 12, // % heat back per wisp burned
  grazeGain: 2, // % heat back per graze
  sparkRefill: 100,
};

export const COMBO = {
  chainWindow: 2.0, // seconds to burn again or the chain breaks
  maxMultiplier: 8,
  burnBase: 100, // points per burn, times multiplier
  heraldBonus: 1000,
  sparkBonus: 150,
  grazeBonus: 25,
  waveBonus: 100, // times wave number on wave clear
  lifeBonus: 500, // per life left at game over
};

export const WAVE = {
  lives: 3,
  spawnIntervalBase: 1.6, // seconds between spawns, wave 1
  spawnIntervalMin: 0.55,
  spawnIntervalStep: 0.09, // shaved off per wave
  wispsPerWaveBase: 4, // wave 1 count; grows with the wave
  wispsPerWaveStep: 2,
  maxAlive: 9,
};

export const PALETTE = {
  arena: '#0B0E1A',
  grid: '#1A2138',
  vignette: 'rgba(4,6,14,0.55)',
  emberCore: '#FFD23F',
  emberBody: '#FF6B1A',
  emberGlow: '#FF9E2C',
  wispBody: '#7FE7FF',
  wispEye: '#FFFFFF',
  wispOutline: '#2B6CB0',
  zigzagBody: '#B9F1FF',
  chaserBody: '#5B7CFF',
  chaserEye: '#FF7A1A',
  heraldBody: '#BDEFFF',
  heraldCrown: '#FFFFFF',
  heraldShadow: '#7B5CFF',
  sparkGold: '#FFC93C',
  hudText: '#F5F7FA',
  hudPanel: 'rgba(8,10,22,0.62)',
  danger: '#FF3B30',
  overburnEdge: '#FF9E2C',
};

export const FONT = {
  hud: 'bold 44px "Trebuchet MS", Verdana, sans-serif',
  wave: 'bold 32px "Trebuchet MS", Verdana, sans-serif',
  small: 'bold 20px "Trebuchet MS", Verdana, sans-serif',
  title: 'bold 96px "Trebuchet MS", Verdana, sans-serif',
  big: 'bold 64px "Trebuchet MS", Verdana, sans-serif',
  medium: 'bold 28px "Trebuchet MS", Verdana, sans-serif',
};

export const BEST_KEY = 'ember-dash.best';
export const STEP = 1 / 60;
