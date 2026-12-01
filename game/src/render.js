// render.js — draws EVERYTHING: player ember, three wisp types, Herald,
// HUD, title and game over. Figures are big and bold from the start:
// player 72 px, wisp 56 px, Herald ~120 px on a 1280x720 field.
import { FIELD_W, FIELD_H, PALETTE, FONT, WISP } from './config.js';
import { chainFraction } from './combo.js';
import { shakeOffset } from './effects.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArena(ctx, world) {
  ctx.fillStyle = PALETTE.arena;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  // Faint grid so the dark field is not a flat void.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < FIELD_W; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD_H);
  }
  for (let y = 80; y < FIELD_H; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD_W, y);
  }
  ctx.stroke();
  // Soft vignette: the edges fall away, the centre stays lit.
  const g = ctx.createRadialGradient(640, 360, 240, 640, 360, 760);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, PALETTE.vignette);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
}

export function drawPlayer(ctx, world) {
  const p = world.player;
  const t = world.time;
  const heatFrac = Math.max(0, world.heat / 100);
  // Glow breathes with heat: a cold ember visibly dims.
  const glowR = p.radius * (1.9 + 0.25 * Math.sin(t * 3.1)) * (0.55 + 0.45 * heatFrac);
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, glowR);
  glow.addColorStop(0, 'rgba(255,158,44,0.55)');
  glow.addColorStop(0.6, 'rgba(255,107,26,0.22)');
  glow.addColorStop(1, 'rgba(255,107,26,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Dash trail ribbon: a hot yellow core inside a wider orange wash,
  // tapering with age — it must read as fire, never as a brown stick.
  for (const tr of world.fx.trails) {
    const a = tr.life / tr.maxLife;
    ctx.strokeStyle = `rgba(255,110,20,${(a * 0.4).toFixed(3)})`;
    ctx.lineWidth = 26 * a + 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tr.x - tr.dirX * 60, tr.y - tr.dirY * 60);
    ctx.lineTo(tr.x, tr.y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,210,63,${(a * 0.75).toFixed(3)})`;
    ctx.lineWidth = 9 * a + 2;
    ctx.beginPath();
    ctx.moveTo(tr.x - tr.dirX * 55, tr.y - tr.dirY * 55);
    ctx.lineTo(tr.x, tr.y);
    ctx.stroke();
  }

  const blink = (Math.sin(t * 1.7) > 0.985) ? 0.15 : 1; // the ember blinks
  const dashStretch = p.dashTimer > 0 ? 1.28 : 1;
  const lean = p.lean || 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(lean * 0.6);
  ctx.scale(dashStretch, 1 / Math.sqrt(dashStretch));
  if (p.invuln > 0 && Math.floor(t * 14) % 2 === 0 && p.dashTimer <= 0) ctx.globalAlpha = 0.45;

  // Three flickering flame tongues — tall enough to clear the body circle,
  // so the ember reads as living fire, never a still logo ball.
  const tongues = [
    { phase: 0, h: 1.25, w: 0.62, col: PALETTE.emberBody },
    { phase: 2.1, h: 1.0, w: 0.45, col: '#FF8A1E' },
    { phase: 4.2, h: 0.78, w: 0.3, col: PALETTE.emberCore },
  ];
  for (const tg of tongues) {
    const sway = Math.sin(t * 6 + tg.phase) * 7;
    const h = p.radius * 1.5 * tg.h * (0.9 + 0.16 * Math.sin(t * 9 + tg.phase * 2));
    const w = p.radius * tg.w;
    ctx.fillStyle = tg.col;
    ctx.beginPath();
    ctx.moveTo(-w, p.radius * 0.4);
    ctx.quadraticCurveTo(-w * 1.25, -h * 0.45, sway, -h);
    ctx.quadraticCurveTo(w * 1.25, -h * 0.45, w, p.radius * 0.4);
    ctx.quadraticCurveTo(0, p.radius * 0.85, -w, p.radius * 0.4);
    ctx.fill();
  }
  // Round body — slightly smaller than the flame span so the tongues show.
  const body = ctx.createRadialGradient(-8, -10, 4, 0, 0, p.radius);
  body.addColorStop(0, PALETTE.emberCore);
  body.addColorStop(0.55, PALETTE.emberBody);
  body.addColorStop(1, '#C23E00');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 0.86, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look toward the direction of travel.
  const lookX = Math.max(-6, Math.min(6, p.dirX * 6));
  const lookY = Math.max(-4, Math.min(4, p.dirY * 4));
  ctx.fillStyle = '#1A0D00';
  ctx.beginPath();
  ctx.ellipse(-13 + lookX, -6 + lookY, 5.5, 8 * blink, 0, 0, Math.PI * 2);
  ctx.ellipse(13 + lookX, -6 + lookY, 5.5, 8 * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  // Determined little grin.
  ctx.strokeStyle = '#1A0D00';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(lookX, 12 + lookY, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawWispEyes(ctx, w, eyeColor, angry) {
  ctx.fillStyle = eyeColor;
  const s = angry ? 0.4 : 1;
  ctx.beginPath();
  ctx.ellipse(-11, -4, 6, 7 * s, angry ? -0.4 : 0, 0, Math.PI * 2);
  ctx.ellipse(11, -4, 6, 7 * s, angry ? 0.4 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0B2A4A';
  ctx.beginPath();
  ctx.arc(-11, -4, 2.6, 0, Math.PI * 2);
  ctx.arc(11, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWisp(ctx, world, w) {
  const bob = Math.sin(w.pulse) * 3;
  const r = w.radius;
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  if (w.spawnArrow > 0) ctx.globalAlpha = 0.45 + 0.55 * (1 - w.spawnArrow / 0.5);
  if (w.telegraph > 0 && w.telegraph < 0.45) {
    // About to lunge: flash white-hot so the death always has a visible cause.
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 30);
  }
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2);
  glow.addColorStop(0, 'rgba(127,231,255,0.35)');
  glow.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
  ctx.fill();

  if (w.type === 'zigzag') {
    // Pale diamond with narrowed eyes + a faint zig-zag wake.
    ctx.strokeStyle = 'rgba(185,241,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 1.6, 0);
    ctx.lineTo(-r * 1.1, -10);
    ctx.lineTo(-r * 0.6, 10);
    ctx.lineTo(-r * 0.1, -10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.zigzagBody;
    ctx.strokeStyle = PALETTE.wispOutline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.85, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawWispEyes(ctx, w, '#FFFFFF', true);
  } else if (w.type === 'chaser') {
    // Bigger, horned, deep blue with burning orange eyes — the nearest threat.
    ctx.fillStyle = PALETTE.chaserBody;
    ctx.strokeStyle = '#2B3A8F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.75);
    ctx.lineTo(-r * 0.95, -r * 1.35);
    ctx.lineTo(-r * 0.2, -r * 0.95);
    ctx.moveTo(r * 0.5, -r * 0.75);
    ctx.lineTo(r * 0.95, -r * 1.35);
    ctx.lineTo(r * 0.2, -r * 0.95);
    ctx.fill();
    ctx.stroke();
    const body = ctx.createRadialGradient(-6, -8, 4, 0, 0, r);
    body.addColorStop(0, '#8FA8FF');
    body.addColorStop(1, PALETTE.chaserBody);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawWispEyes(ctx, w, PALETTE.chaserEye, true);
  } else if (w.type === 'mini') {
    // Cracked shard of the Herald.
    ctx.fillStyle = PALETTE.wispBody;
    ctx.strokeStyle = PALETTE.wispOutline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#2B6CB0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.4);
    ctx.lineTo(0, 0);
    ctx.lineTo(r * 0.4, -r * 0.5);
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 0.2, r * 0.6);
    ctx.stroke();
    drawWispEyes(ctx, w, '#FFFFFF', false);
  } else {
    // Normal: round cyan wisp, calm round eyes.
    const body = ctx.createRadialGradient(-7, -9, 4, 0, 0, r);
    body.addColorStop(0, '#D8F8FF');
    body.addColorStop(0.6, PALETTE.wispBody);
    body.addColorStop(1, '#3FA8D8');
    ctx.fillStyle = body;
    ctx.strokeStyle = PALETTE.wispOutline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wavy frozen tail.
    ctx.strokeStyle = 'rgba(127,231,255,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.7);
    ctx.quadraticCurveTo(0, r * 1.3, r * 0.5, r * 0.7);
    ctx.stroke();
    drawWispEyes(ctx, w, '#FFFFFF', false);
  }
  ctx.restore();
}

export function drawHerald(ctx, world, h) {
  const t = world.time;
  const r = h.radius;
  const frozen = h.freezeTimer > 0;
  ctx.save();
  ctx.translate(h.x, h.y + Math.sin(h.pulse) * 3);
  const shadow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.1);
  shadow.addColorStop(0, 'rgba(123,92,255,0.4)');
  shadow.addColorStop(1, 'rgba(123,92,255,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // Ice crown.
  ctx.fillStyle = PALETTE.heraldCrown;
  ctx.strokeStyle = '#8FB8FF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.72);
  ctx.lineTo(-r * 0.42, -r * 1.35);
  ctx.lineTo(-r * 0.2, -r * 0.85);
  ctx.lineTo(0, -r * 1.5);
  ctx.lineTo(r * 0.2, -r * 0.85);
  ctx.lineTo(r * 0.42, -r * 1.35);
  ctx.lineTo(r * 0.62, -r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Massive frost body.
  const body = ctx.createRadialGradient(-14, -18, 6, 0, 0, r);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.5, PALETTE.heraldBody);
  body.addColorStop(1, '#5FB8E8');
  ctx.fillStyle = body;
  ctx.strokeStyle = frozen ? '#FFFFFF' : '#2B6CB0';
  ctx.lineWidth = frozen ? 6 : 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Frozen cracks.
  ctx.strokeStyle = 'rgba(43,108,176,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.2);
  ctx.lineTo(-r * 0.1, r * 0.2);
  ctx.lineTo(-r * 0.35, r * 0.55);
  ctx.moveTo(r * 0.4, -r * 0.4);
  ctx.lineTo(r * 0.15, r * 0.1);
  ctx.lineTo(r * 0.5, r * 0.35);
  ctx.stroke();
  // Heavy-lidded, glaring eyes + frown.
  ctx.fillStyle = '#0B2A4A';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.12, 10, 12, -0.35, 0, Math.PI * 2);
  ctx.ellipse(r * 0.32, -r * 0.12, 10, 12, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0B2A4A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, r * 0.45, 16, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  // Hit pips: how many dash hits remain.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < h.hits ? 'rgba(255,210,63,0.9)' : 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(-44 + i * 22, r + 26, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  void t;
}

export function drawShards(ctx, world) {
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.fillStyle = '#D8F8FF';
    ctx.strokeStyle = '#2B6CB0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPowerups(ctx, world) {
  for (const p of world.powerups) {
    const bobY = Math.sin(p.bob) * 5;
    const pulse = 1 + 0.12 * Math.sin(p.bob * 2);
    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
    glow.addColorStop(0, p.kind === 'spark' ? 'rgba(255,201,60,0.5)' : 'rgba(127,231,255,0.4)');
    glow.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    if (p.kind === 'spark') {
      ctx.fillStyle = PALETTE.sparkGold;
      ctx.strokeStyle = '#8A5A00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(7, -7);
      ctx.lineTo(24, 0);
      ctx.lineTo(7, 7);
      ctx.lineTo(0, 24);
      ctx.lineTo(-7, 7);
      ctx.lineTo(-24, 0);
      ctx.lineTo(-7, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'shield') {
      ctx.fillStyle = '#7FE7FF';
      ctx.strokeStyle = '#2B6CB0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(20, -14);
      ctx.lineTo(20, 4);
      ctx.quadraticCurveTo(20, 20, 0, 26);
      ctx.quadraticCurveTo(-20, 20, -20, 4);
      ctx.lineTo(-20, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FF6B1A';
      ctx.strokeStyle = '#8A2A00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(8, -8);
      ctx.lineTo(24, -6);
      ctx.lineTo(12, 6);
      ctx.lineTo(16, 22);
      ctx.lineTo(0, 12);
      ctx.lineTo(-16, 22);
      ctx.lineTo(-12, 6);
      ctx.lineTo(-24, -6);
      ctx.lineTo(-8, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx, world) {
  for (const pt of world.fx.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const t of world.fx.texts) {
    const a = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = a;
    ctx.font = t.big ? FONT.medium : FONT.small;
    ctx.textAlign = 'center';
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHUD(ctx, world) {
  const combo = world.combo;
  // Top-centre score panel.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 440, 10, 400, 108, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'center';
  ctx.font = FONT.hud;
  ctx.fillText(`SCORE ${String(combo.score).padStart(6, '0')}`, 640, 56);
  // Chain bar under the score, visibly shrinking.
  const chainFrac = chainFraction(combo);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 500, 66, 280, 12, 6);
  ctx.fill();
  if (combo.chain > 0) {
    ctx.fillStyle = combo.chain >= 4 ? '#FFD23F' : '#FF9E2C';
    roundRect(ctx, 500, 66, 280 * chainFrac, 12, 6);
    ctx.fill();
    ctx.font = FONT.small;
    ctx.fillText(`CHAIN x${combo.multiplier}`, 640, 104);
  } else {
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(245,247,250,0.6)';
    ctx.fillText('DASH TO BURN — CHAIN THE BURNS', 640, 104);
  }

  // Lives, top-left: ember icons + shield.
  ctx.textAlign = 'left';
  ctx.font = FONT.wave;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('LIVES', 24, 44);
  for (let i = 0; i < 3; i++) {
    const x = 42 + i * 40;
    const y = 66;
    ctx.fillStyle = i < world.lives ? PALETTE.emberBody : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    if (i < world.lives) {
      ctx.fillStyle = PALETTE.emberCore;
      ctx.beginPath();
      ctx.arc(x - 3, y - 3, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (world.shield) {
    ctx.fillStyle = '#7FE7FF';
    ctx.beginPath();
    ctx.moveTo(168, 52);
    ctx.lineTo(184, 58);
    ctx.lineTo(184, 70);
    ctx.quadraticCurveTo(184, 80, 176, 84);
    ctx.quadraticCurveTo(168, 80, 168, 70);
    ctx.lineTo(168, 58);
    ctx.closePath();
    ctx.fill();
  }

  // Wave + best, top-right.
  ctx.textAlign = 'right';
  ctx.font = FONT.wave;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`WAVE ${world.wave}`, FIELD_W - 24, 44);
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(245,247,250,0.75)';
  ctx.fillText(`BEST ${world.best.toLocaleString('en-US')}`, FIELD_W - 24, 72);

  // Heat bar, bottom-centre. Blinks red under 25%.
  const heatFrac = Math.max(0, world.heat / 100);
  const lowHeat = world.heat < 25 && Math.floor(world.time * 4) % 2 === 0;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 480, 668, 320, 34, 10);
  ctx.fill();
  ctx.fillStyle = lowHeat ? '#FF3B30' : heatFrac < 0.5 ? '#FF9E2C' : '#FF6B1A';
  roundRect(ctx, 486, 674, 308 * heatFrac, 22, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT.small;
  ctx.textAlign = 'center';
  ctx.fillText('HEAT', 640, 660);
  ctx.fillText(`${Math.ceil(world.heat)}%`, 640, 696);

  // Overburn edge.
  if (combo.overburn) {
    ctx.strokeStyle = PALETTE.overburnEdge;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, FIELD_W - 10, FIELD_H - 10);
    ctx.font = FONT.medium;
    ctx.fillStyle = PALETTE.overburnEdge;
    ctx.textAlign = 'center';
    ctx.fillText('OVERBURN!  x2 POINTS', 640, 150);
  }

  // Tutorial hint: stays until the first burn lands.
  if (world.tutorial && !world.firstBurnDone && world.screen === 'play') {
    ctx.font = FONT.medium;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD23F';
    ctx.fillText('SPACE / CLICK — DASH THROUGH THE WISPS', 640, 620);
    ctx.font = FONT.small;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText('TOUCH WITHOUT DASHING HURTS — BURN TO STAY LIT', 640, 648);
  }

  // Wave banner.
  if (world.fx.banner) {
    const a = Math.min(1, world.fx.banner.timer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = FONT.big;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(world.fx.banner.text, 640, 330);
    if (world.fx.banner.sub) {
      ctx.font = FONT.medium;
      ctx.fillStyle = '#FFD23F';
      ctx.fillText(world.fx.banner.sub, 640, 372);
    }
    ctx.globalAlpha = 1;
  }

  // Red edge flash on hit.
  if (world.fx.flashRed > 0) {
    ctx.strokeStyle = `rgba(255,59,48,${Math.min(0.9, world.fx.flashRed).toFixed(3)})`;
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, FIELD_W - 16, FIELD_H - 16);
  }
}

export function drawTitle(ctx, world) {
  drawArena(ctx, world);
  // Big mascot ember, alive: flame tongues sway even on the title screen.
  // Drawn with a throwaway player object so the real player state is untouched.
  world.heat = 100;
  const mascot = {
    ...world.player, x: 640, y: 300, radius: 72,
    dashTimer: 0, invuln: 0, moving: false, lean: 0, dirX: 0, dirY: 0,
  };
  const keepPlayer = world.player;
  world.player = mascot;
  drawPlayer(ctx, world);
  world.player = keepPlayer;

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT.title;
  ctx.fillText('EMBER DASH', 640, 130);
  ctx.font = FONT.medium;
  ctx.fillStyle = '#FFD23F';
  ctx.fillText('ONE LAST EMBER AGAINST THE FROZEN NIGHT', 640, 172);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`BEST ${world.best.toLocaleString('en-US')}`, 640, 452);
  ctx.fillText('WASD / ARROWS or MOUSE — MOVE', 640, 500);
  ctx.fillText('SPACE / CLICK — DASH THROUGH THE WISPS TO BURN THEM', 640, 532);
  ctx.fillText('TOUCH WITHOUT DASHING HURTS — BURN TO STAY LIT', 640, 564);
  ctx.fillText('R — INSTANT RESTART      P — PAUSE      M — MUTE', 640, 596);
  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.font = FONT.medium;
    ctx.fillStyle = '#FFD23F';
    ctx.fillText('PRESS ENTER / CLICK TO START', 640, 652);
  }
}

export function drawGameOver(ctx, world) {
  drawArena(ctx, world);
  for (const w of world.wisps) {
    if (w.kind === 'herald') drawHerald(ctx, world, w);
    else drawWisp(ctx, world, w);
  }
  drawParticles(ctx, world);
  ctx.fillStyle = 'rgba(5,7,15,0.78)';
  roundRect(ctx, 290, 150, 700, 420, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.emberGlow;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 150, 700, 420, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT.big;
  ctx.fillText('GAME OVER', 640, 230);
  ctx.font = FONT.medium;
  ctx.fillStyle = '#FFD23F';
  ctx.fillText(world.gameOverReason === 'cold' ? 'THE EMBER FADES...' : 'FROZEN IN THE DARK', 640, 276);
  ctx.font = FONT.hud;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`FINAL SCORE ${world.combo.score.toLocaleString('en-US')}`, 640, 350);
  ctx.font = FONT.medium;
  ctx.fillText(`BEST ${world.best.toLocaleString('en-US')}      WAVE REACHED ${world.wave}`, 640, 404);
  ctx.fillText(`BEST CHAIN x${world.combo.bestChain}`, 640, 446);
  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.font = FONT.medium;
    ctx.fillStyle = '#FFD23F';
    ctx.fillText('PRESS R — INSTANT RESTART', 640, 520);
  }
}

export function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(5,7,15,0.7)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT.big;
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = FONT.medium;
  ctx.fillStyle = '#FFD23F';
  ctx.fillText('P TO RESUME', 640, 392);
}

export function drawWorld(ctx, world) {
  const off = shakeOffset(world.fx);
  ctx.save();
  ctx.translate(off.x, off.y);
  drawArena(ctx, world);
  // Spawn telegraph arrows at the arena edge.
  for (const w of world.wisps) {
    if (w.spawnArrow > 0 && w.kind === 'wisp') {
      ctx.fillStyle = 'rgba(127,231,255,0.9)';
      ctx.font = FONT.medium;
      ctx.textAlign = 'center';
      const ax = Math.max(30, Math.min(FIELD_W - 30, w.x));
      const ay = Math.max(30, Math.min(FIELD_H - 30, w.y));
      ctx.fillText('▼', ax, Math.min(40, ay));
    }
  }
  drawPowerups(ctx, world);
  for (const w of world.wisps) {
    if (w.kind === 'herald') drawHerald(ctx, world, w);
    else drawWisp(ctx, world, w);
  }
  drawShards(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawHUD(ctx, world);
}
