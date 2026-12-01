// input.js — keyboard + mouse. One set of actions works from either device:
// keyboard alone (WASD/arrows + Space) or mouse alone (move + click to dash).
import { FIELD_W, FIELD_H } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    mouseX: FIELD_W / 2,
    mouseY: FIELD_H / 2,
    pointerMode: false, // true once the mouse moves; a key press hands back to keyboard
    dashQueued: false,
    startQueued: false,
    restartQueued: false,
    pauseQueued: false,
    muteQueued: false,
  };

  function toGameCoords(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * FIELD_W,
      y: ((clientY - r.top) / r.height) * FIELD_H,
    };
  }

  function keyDir() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const s = Math.SQRT1_2;
      x *= s;
      y *= s;
    }
    return { x, y };
  }

  function readMove() {
    if (state.pointerMode) {
      // Pointer-follow: the ember chases the cursor, eased so it never snaps.
      const dx = state.mouseX - state.px;
      const dy = state.mouseY - state.py;
      const d = Math.hypot(dx, dy);
      if (d < 6) return { x: 0, y: 0 };
      return { x: dx / d, y: dy / d, mag: Math.min(1, d / 90) };
    }
    return keyDir();
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);
    state.pointerMode = false;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      state.dashQueued = true;
    }
    if (e.code === 'Enter') state.startQueued = true;
    if (e.code === 'KeyR') state.restartQueued = true;
    if (e.code === 'KeyP' || e.code === 'Escape') state.pauseQueued = true;
    if (e.code === 'KeyM') state.muteQueued = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.pointerMode = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGameCoords(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.pointerMode = true;
    if (e.button === 0) {
      state.dashQueued = true;
      state.startQueued = true;
    }
  });
  // Right-click must never steal focus with a context menu mid-game.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    state,
    // Called at the top of every step() so input answers on the same frame.
    poll(playerX, playerY) {
      state.px = playerX;
      state.py = playerY;
      const mv = readMove();
      state.moveX = mv.x;
      state.moveY = mv.y;
      state.moveMag = mv.mag === undefined ? 1 : mv.mag;
      // Dash direction: last move direction, or toward the cursor in pointer mode.
      let dx = state.moveX;
      let dy = state.moveY;
      if (state.pointerMode) {
        const cx = state.mouseX - playerX;
        const cy = state.mouseY - playerY;
        const d = Math.hypot(cx, cy);
        if (d > 8) {
          dx = cx / d;
          dy = cy / d;
        }
      }
      if (dx === 0 && dy === 0) {
        dx = state.lastDirX === undefined ? 1 : state.lastDirX;
        dy = state.lastDirY === undefined ? 0 : state.lastDirY;
      }
      state.lastDirX = dx;
      state.lastDirY = dy;
      state.dashDirX = dx;
      state.dashDirY = dy;
      return state;
    },
    consumeDash() {
      const q = state.dashQueued;
      state.dashQueued = false;
      return q;
    },
    consumeStart() {
      const q = state.startQueued;
      state.startQueued = false;
      return q;
    },
    consumeRestart() {
      const q = state.restartQueued;
      state.restartQueued = false;
      return q;
    },
    consumePause() {
      const q = state.pauseQueued;
      state.pauseQueued = false;
      return q;
    },
    consumeMute() {
      const q = state.muteQueued;
      state.muteQueued = false;
      return q;
    },
  };
}
