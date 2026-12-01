// test-logic.mjs — headless logic test for EMBER DASH (node, no browser).
// Run: node test-logic.mjs
import { createWorld, resetWorld, stepWorld } from './game/src/world.js';
import { spawnWave } from './game/src/enemies.js';

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) { passed += 1; console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`); }
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}

// Minimal input stub: no keys, no dash, no movement.
function stubInput(overrides) {
  const o = overrides || {};
  return {
    poll() {
      return { moveX: o.moveX || 0, moveY: o.moveY || 0, moveMag: 1, dashDirX: 1, dashDirY: 0 };
    },
    consumeDash() { const v = !!o.dash; o.dash = false; return v; },
    consumeStart() { return false; },
    consumeRestart() { return false; },
    consumePause() { return false; },
    consumeMute() { return false; },
  };
}

function freshPlay(seed) {
  const w = createWorld(seed === undefined ? 7 : seed, null);
  w.screen = 'play';
  spawnWave(w, 1);
  return w;
}

// 1. 600 ticks without error.
{
  const w = freshPlay(7);
  const input = stubInput();
  let err = null;
  try {
    for (let i = 0; i < 600; i++) stepWorld(w, input, 1 / 60);
  } catch (e) { err = e; }
  check('600 ticks run without error', err === null, err ? String(err) : `screen=${w.screen} wave=${w.wave}`);
}

// 2. Dash burns a wisp in range.
{
  const w = freshPlay(11);
  w.wisps = [{ kind: 'wisp', type: 'normal', x: w.player.x + 60, y: w.player.y, radius: 28, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0, spawnArrow: 0 }];
  w.spawnedThisWave = w.toSpawnThisWave; // no more spawns to confuse the count
  const before = w.combo.score;
  const input = stubInput({ dash: true });
  stepWorld(w, input, 1 / 60);
  check('dash burns a wisp in range', w.wisps.length === 0 && w.combo.score > before, `score ${before} -> ${w.combo.score}`);
}

// 3. Touch without dash loses a life.
{
  const w = freshPlay(13);
  w.tutorialGrace = false; // grace only covers the very first touch of wave 1
  w.firstBurnDone = true;
  w.wisps = [{ kind: 'wisp', type: 'normal', x: w.player.x + 10, y: w.player.y, radius: 28, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0, spawnArrow: 0 }];
  w.spawnedThisWave = w.toSpawnThisWave;
  const lives = w.lives;
  stepWorld(w, stubInput(), 1 / 60);
  check('touch without dash loses 1 life', w.lives === lives - 1, `lives ${lives} -> ${w.lives}`);
}

// 4. Heat 0 -> game over (cold).
{
  const w = freshPlay(17);
  w.lives = 1;
  w.heat = 0.01;
  let ticks = 0;
  while (w.screen === 'play' && ticks < 300) {
    stepWorld(w, stubInput(), 1 / 60);
    ticks += 1;
  }
  check('heat 0 ends the game', w.screen === 'over' && w.gameOverReason === 'cold', `screen=${w.screen} reason=${w.gameOverReason} ticks=${ticks}`);
}

// 5. Chain of 3 burns -> multiplier x3.
{
  const w = freshPlay(19);
  const mk = (x) => ({ kind: 'wisp', type: 'normal', x, y: w.player.y, radius: 28, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0, spawnArrow: 0 });
  for (let n = 0; n < 3; n++) {
    w.wisps = [mk(w.player.x + 60)];
    w.spawnedThisWave = w.toSpawnThisWave;
    w.player.dashCooldown = 0;
    w.player.dashTimer = 0;
    stepWorld(w, stubInput({ dash: true }), 1 / 60);
    // Let the hit-stop tick away so the next burn registers.
    for (let i = 0; i < 5; i++) stepWorld(w, stubInput(), 1 / 60);
  }
  check('3 chained burns -> multiplier x3', w.combo.multiplier === 3, `multiplier=x${w.combo.multiplier} chain=${w.combo.chain} score=${w.combo.score}`);
}

// 6. Boss wave 5 spawns exactly 1 Herald.
{
  const w = createWorld(23, null);
  w.screen = 'play';
  spawnWave(w, 5);
  const heralds = w.wisps.filter((x) => x.kind === 'herald');
  check('wave 5 spawns exactly 1 Herald', heralds.length === 1 && w.herald === heralds[0], `heralds=${heralds.length}`);
}

// 7. Graze +25.
{
  const w = freshPlay(29);
  const touch = w.player.radius * 0.82 + 28 * 0.9;
  w.wisps = [{ kind: 'wisp', type: 'normal', x: w.player.x + touch + 12, y: w.player.y, radius: 28, speed: 0, vx: 0, vy: 0, zigPhase: 0, telegraph: 0, lunging: false, lungeTimer: 0, grazed: false, pulse: 0, spawnArrow: 0 }];
  w.spawnedThisWave = w.toSpawnThisWave;
  const before = w.combo.score;
  stepWorld(w, stubInput(), 1 / 60);
  check('graze awards +25', w.combo.score === before + 25, `score ${before} -> ${w.combo.score}`);
}

// 8. Anti-ramming gate: an autopilot that dashes straight at the boss non-stop
// must NOT kill the Herald within 10 seconds (or must die trying).
{
  const w = createWorld(31, null);
  w.screen = 'play';
  spawnWave(w, 5);
  w.spawnedThisWave = w.toSpawnThisWave;
  w.wisps = w.wisps.filter((x) => x.kind === 'herald'); // boss alone, no adds
  const h = w.herald;
  let ticks = 0;
  while (ticks < 600 && w.screen === 'play' && w.herald) {
    const dx = h.x - w.player.x;
    const dy = h.y - w.player.y;
    const d = Math.hypot(dx, dy) || 1;
    const input = stubInput({ dash: true, moveX: dx / d, moveY: dy / d });
    // Steer the dash toward the boss every tick.
    input.poll = () => ({ moveX: dx / d, moveY: dy / d, moveMag: 1, dashDirX: dx / d, dashDirY: dy / d });
    w.player.dashCooldown = 0; // autopilot mashes dash the instant it can
    stepWorld(w, input, 1 / 60);
    ticks += 1;
  }
  const bossAlive = !!w.herald;
  check('ramming autopilot fails to kill boss in 10s', bossAlive || w.screen === 'over', `boss alive=${bossAlive} hits=${h.hits} lives=${w.lives} screen=${w.screen} ticks=${ticks}`);
}

// 9. Wave-1 tutorial: a dumb autopilot that walks into the first wisp without
// dashing gets the hint + a bounce, not an instant death.
{
  const w = freshPlay(37);
  spawnWave(w, 1);
  w.tutorialGrace = true;
  const input = stubInput();
  let sawHint = w.tutorial && !w.firstBurnDone;
  let livesAtGraceUse = null;
  let ticks = 0;
  while (ticks < 900 && w.screen === 'play' && livesAtGraceUse === null) {
    const target = w.wisps[0];
    if (target) {
      const dx = target.x - w.player.x;
      const dy = target.y - w.player.y;
      const d = Math.hypot(dx, dy) || 1;
      input.poll = () => ({ moveX: dx / d, moveY: dy / d, moveMag: 1, dashDirX: dx / d, dashDirY: dy / d });
    }
    stepWorld(w, input, 1 / 60);
    ticks += 1;
    if (!w.tutorialGrace) livesAtGraceUse = w.lives; // lives the moment grace is spent
  }
  check('wave-1 first touch bounces (grace), hint visible', sawHint && livesAtGraceUse === 3, `lives at grace use=${livesAtGraceUse} ticks=${ticks}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
