// combo.js — chain / multiplier / score. A burn within the chain window
// raises the multiplier; waiting too long, or dying, drops it back to x1.
import { COMBO } from './config.js';

export function createCombo() {
  return {
    score: 0,
    chain: 0,
    chainTimer: 0,
    multiplier: 1,
    bestChain: 0,
    overburnTimer: 0,
    overburn: false,
  };
}

export function chainWindowLeft(combo) {
  return combo.chain > 0 ? Math.max(0, combo.chainTimer) : 0;
}

// Fraction of the chain window left, for the shrinking chain bar in the HUD.
export function chainFraction(combo) {
  if (combo.chain <= 0) return 0;
  return Math.max(0, Math.min(1, combo.chainTimer / COMBO.chainWindow));
}

export function currentMultiplier(combo) {
  return combo.multiplier * (combo.overburn ? 2 : 1);
}

// A wisp burned. Returns the points awarded (before floating text).
export function addBurn(combo, x, y) {
  if (combo.chainTimer > 0) {
    combo.chain += 1;
  } else {
    combo.chain = 1;
  }
  combo.chainTimer = COMBO.chainWindow;
  combo.multiplier = Math.min(COMBO.maxMultiplier, combo.chain);
  if (combo.chain > combo.bestChain) combo.bestChain = combo.chain;
  const pts = COMBO.burnBase * currentMultiplier(combo);
  combo.score += pts;
  return { points: pts, chain: combo.chain, multiplier: combo.multiplier, x, y };
}

// Passing within graze range without touching: small points, small heat.
export function addGraze(combo) {
  combo.score += COMBO.grazeBonus;
  return COMBO.grazeBonus;
}

export function addHeraldKill(combo) {
  const pts = COMBO.heraldBonus * (combo.overburn ? 2 : 1);
  combo.score += pts;
  return pts;
}

export function addSpark(combo) {
  const pts = COMBO.sparkBonus * (combo.overburn ? 2 : 1);
  combo.score += pts;
  return pts;
}

export function addWaveBonus(combo, wave) {
  const pts = COMBO.waveBonus * wave;
  combo.score += pts;
  return pts;
}

export function addLifeBonus(combo, lives) {
  const pts = COMBO.lifeBonus * lives;
  combo.score += pts;
  return pts;
}

export function breakChain(combo) {
  combo.chain = 0;
  combo.chainTimer = 0;
  combo.multiplier = 1;
}

export function tickCombo(combo, dt) {
  if (combo.chainTimer > 0) {
    combo.chainTimer -= dt;
    if (combo.chainTimer <= 0) breakChain(combo);
  }
  if (combo.overburnTimer > 0) {
    combo.overburnTimer -= dt;
    if (combo.overburnTimer <= 0) combo.overburn = false;
  }
}
