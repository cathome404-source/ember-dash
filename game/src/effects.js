// effects.js — particles, dash trails, floating text, screen shake, hit-stop.
// Pure data: no canvas, no DOM, so world.js can use it headless.
export function createEffects() {
  return {
    particles: [],
    trails: [],
    texts: [],
    shakeTime: 0,
    shakeMag: 0,
    hitStop: 0,
    flashRed: 0,
    banner: null, // { text, sub, timer }
  };
}

export function spawnBurst(fx, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
      size: 3 + Math.random() * 6,
      color,
    });
  }
  if (fx.particles.length > 420) fx.particles.splice(0, fx.particles.length - 420);
}

export function spawnTrail(fx, x, y, dirX, dirY) {
  fx.trails.push({ x, y, dirX, dirY, life: 0.28, maxLife: 0.28 });
  if (fx.trails.length > 60) fx.trails.shift();
}

export function floatingText(fx, x, y, text, color, big) {
  fx.texts.push({ x, y, text, color, life: 1.1, maxLife: 1.1, big: !!big });
  if (fx.texts.length > 24) fx.texts.shift();
}

export function shake(fx, time, mag) {
  fx.shakeTime = Math.max(fx.shakeTime, time);
  fx.shakeMag = Math.min(14, Math.max(fx.shakeMag, mag));
}

export function showBanner(fx, text, sub, time) {
  fx.banner = { text, sub: sub || '', timer: time || 1.6 };
}

export function tickEffects(fx, dt) {
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const t of fx.trails) t.life -= dt;
  fx.trails = fx.trails.filter((t) => t.life > 0);
  for (const t of fx.texts) {
    t.y -= 42 * dt;
    t.life -= dt;
  }
  fx.texts = fx.texts.filter((t) => t.life > 0);
  if (fx.shakeTime > 0) fx.shakeTime -= dt;
  if (fx.flashRed > 0) fx.flashRed -= dt * 1.4;
  if (fx.hitStop > 0) fx.hitStop -= dt;
  if (fx.banner) {
    fx.banner.timer -= dt;
    if (fx.banner.timer <= 0) fx.banner = null;
  }
}

export function shakeOffset(fx) {
  if (fx.shakeTime <= 0) return { x: 0, y: 0 };
  const m = fx.shakeMag * (fx.shakeTime / 0.4);
  return { x: (Math.random() - 0.5) * 2 * m, y: (Math.random() - 0.5) * 2 * m };
}
