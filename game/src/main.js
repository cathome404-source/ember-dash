// main.js — 60 Hz fixed-step loop, screen state machine
// (TITLE / PLAY / OVER / PAUSED), canvas scaling, wiring.
import { FIELD_W, FIELD_H, STEP, BEST_KEY } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { drawWorld, drawTitle, drawGameOver, drawPaused } from './render.js';
import { buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (e) {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch (e) {
    // Private mode etc: best score simply does not persist.
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD_W, window.innerHeight / FIELD_H);
  canvas.style.width = `${Math.floor(FIELD_W * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD_H * scale)}px`;
}

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const audio = createAudio();
const input = createInput(canvas);

let world;
if (shotKind) {
  // Deterministic screenshot scene: render the staged world, frozen.
  world = buildShotWorld(shotKind);
  world.best = Math.max(world.best, readBest());
  const renderShot = () => {
    if (world.screen === 'title') drawTitle(ctx, world);
    else if (world.screen === 'over') drawGameOver(ctx, world);
    else drawWorld(ctx, world);
  };
  renderShot();
  // Keep re-rendering the same frozen frame so the screenshot timing is free.
  setInterval(renderShot, 100);
} else {
  world = createWorld(20261201, audio);
  world.best = readBest();
  world.screen = 'title';

  let acc = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (world.screen === 'paused') {
      // Resume / restart must be answered here: the play branch below never runs.
      if (input.consumePause()) {
        world.screen = 'play';
        audio.startMusic();
      } else if (input.consumeRestart()) {
        resetWorld(world, (Math.random() * 1e9) | 0);
      }
      input.consumeStart(); // a click mid-game must not auto-restart later
      drawWorld(ctx, world);
      drawPaused(ctx, world);
      return;
    }
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      if (world.screen === 'title') {
        world.time += STEP;
        if (input.consumeStart()) {
          audio.unlock();
          resetWorld(world, (Math.random() * 1e9) | 0);
        }
      } else if (world.screen === 'play') {
        input.consumeStart(); // discard: a click is a dash in play, not a start
        if (input.consumePause()) {
          world.screen = 'paused';
          audio.stopMusic();
          break;
        }
        if (input.consumeRestart()) {
          resetWorld(world, (Math.random() * 1e9) | 0);
          break;
        }
        stepWorld(world, input, STEP);
        if (world.screen === 'over') saveBest(world.best);
      } else if (world.screen === 'over') {
        world.time += STEP;
        if (input.consumeRestart() || input.consumeStart()) {
          resetWorld(world, (Math.random() * 1e9) | 0);
        }
      }
      if (input.consumeMute()) {
        audio.setMuted(!audio.isMuted());
        if (!audio.isMuted() && world.screen === 'play') audio.startMusic();
      }
    }
    if (world.screen === 'title') drawTitle(ctx, world);
    else if (world.screen === 'over') drawGameOver(ctx, world);
    else drawWorld(ctx, world);
  }

  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  requestAnimationFrame(frame);
}

// Exposed for live-play verification (keyboard/mouse probes from a test driver).
window.__ember = {
  world,
  input,
  reset: (seed) => resetWorld(world, seed),
  state: () => ({
    screen: world.screen,
    shot: shotKind || null,
    score: world.combo.score,
    lives: world.lives,
    wave: world.wave,
    heat: Math.round(world.heat),
    wisps: world.wisps.length,
    x: Math.round(world.player.x),
    y: Math.round(world.player.y),
  }),
};
