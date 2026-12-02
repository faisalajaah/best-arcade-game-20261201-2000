// The four void creatures. Each has one readable behaviour, so the player
// can learn the threat at a glance: mites chase, spinners strafe and shoot,
// splitters break apart, dashers telegraph a lunge.

import { ENEMY, VIEW, ARENA } from './config.js';
import { range, pick } from './rng.js';

let nextId = 1;

export function spawnEnemy(rng, type, wave) {
  const def = ENEMY[type];
  // Spawn just outside the arena edge, away from the player.
  const side = Math.floor(rng() * 4);
  let x;
  let y;
  if (side === 0) { x = range(rng, 60, VIEW.width - 60); y = ARENA.margin - 20; }
  else if (side === 1) { x = range(rng, 60, VIEW.width - 60); y = VIEW.height - ARENA.margin + 20; }
  else if (side === 2) { x = ARENA.margin - 20; y = range(rng, 60, VIEW.height - 60); }
  else { x = VIEW.width - ARENA.margin + 20; y = range(rng, 60, VIEW.height - 60); }
  const speedScale = 1 + (wave - 1) * 0.045;
  return {
    id: nextId++,
    type,
    x, y,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: def.hp,
    speed: def.speed * speedScale,
    points: def.points,
    color: def.color,
    angle: rng() * Math.PI * 2,
    spin: range(rng, -2.4, 2.4),
    shootTimer: range(rng, 1.2, 2.6),
    dashState: 'stalk', // dasher only: stalk -> aim -> dash -> recover
    dashTimer: range(rng, 1.0, 2.0),
    dashVx: 0,
    dashVy: 0,
    flash: 0,
    nearMissed: false,
  };
}

export function pickWaveType(rng, wave) {
  const table = ['mite', 'mite', 'mite'];
  if (wave >= 2) table.push('mite', 'spinner');
  if (wave >= 3) table.push('spinner', 'spinner');
  if (wave >= 4) table.push('splitter');
  if (wave >= 5) table.push('dasher', 'dasher');
  if (wave >= 7) table.push('splitter', 'dasher');
  return pick(rng, table);
}

function steerToward(e, tx, ty, dt, accel) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.vx += (dx / d) * accel * dt;
  e.vy += (dy / d) * accel * dt;
  const speed = Math.hypot(e.vx, e.vy);
  const cap = e.speed * 1.6;
  if (speed > cap) {
    e.vx = (e.vx / speed) * cap;
    e.vy = (e.vy / speed) * cap;
  }
}

export function updateEnemies(enemies, enemyBullets, player, dt, time, onEnemyShoot) {
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt);
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    e.angle += e.spin * dt;

    if (e.type === 'mite') {
      steerToward(e, player.x, player.y, dt, 420);
    } else if (e.type === 'spinner') {
      // Strafe in a wide orbit, firing slow shots at the player.
      const orbit = Math.atan2(dy, dx) + Math.PI / 2;
      e.vx += Math.cos(orbit) * 160 * dt;
      e.vy += Math.sin(orbit) * 160 * dt;
      e.vx += (dx / dist) * 60 * dt;
      e.vy += (dy / dist) * 60 * dt;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && dist < 520) {
        e.shootTimer = 2.4;
        onEnemyShoot(e, dx / dist, dy / dist);
      }
    } else if (e.type === 'splitter') {
      steerToward(e, player.x, player.y, dt, 200);
    } else if (e.type === 'dasher') {
      e.dashTimer -= dt;
      if (e.dashState === 'stalk') {
        steerToward(e, player.x, player.y, dt, 320);
        if (e.dashTimer <= 0 && dist < 340) {
          e.dashState = 'aim';
          e.dashTimer = 0.45;
          e.vx = 0;
          e.vy = 0;
        }
      } else if (e.dashState === 'aim') {
        e.dashVx = dx / dist;
        e.dashVy = dy / dist;
        if (e.dashTimer <= 0) {
          e.dashState = 'dash';
          e.dashTimer = 0.32;
          e.vx = e.dashVx * 620;
          e.vy = e.dashVy * 620;
        }
      } else if (e.dashState === 'dash') {
        if (e.dashTimer <= 0) {
          e.dashState = 'recover';
          e.dashTimer = 0.9;
        }
      } else {
        e.vx *= 0.9;
        e.vy *= 0.9;
        if (e.dashTimer <= 0) {
          e.dashState = 'stalk';
          e.dashTimer = 1.2 + Math.random() * 1.2;
        }
      }
    }

    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Math.max(ARENA.margin - 30, Math.min(VIEW.width - ARENA.margin + 30, e.x));
    e.y = Math.max(ARENA.margin - 30, Math.min(VIEW.height - ARENA.margin + 30, e.y));
  }

  for (const b of enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  return enemyBullets.filter((b) => b.life > 0 && b.x > -20 && b.x < VIEW.width + 20 && b.y > -20 && b.y < VIEW.height + 20);
}

export function drawEnemies(ctx, enemies) {
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const flash = e.flash > 0;
    ctx.fillStyle = flash ? '#ffffff' : e.color;
    ctx.strokeStyle = flash ? '#ffffff' : e.color;
    if (e.type === 'mite') {
      // Spiked chaser: a rotating triangle with teeth.
      ctx.rotate(e.angle);
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-11, -12);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-11, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a0510';
      ctx.beginPath();
      ctx.arc(3, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'spinner') {
      // Four-armed spinner with a bright core.
      ctx.rotate(e.angle);
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(17, 0);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'splitter') {
      // Heavy hex that cracks open into mites.
      ctx.rotate(e.angle * 0.4);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 26;
        const py = Math.sin(a) * 26;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff2d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff2d0';
      ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.hp, 0, 1);
      ctx.textBaseline = 'alphabetic';
    } else if (e.type === 'dasher') {
      // Needle that flashes white while it aims its lunge.
      if (e.dashState === 'aim') {
        ctx.globalAlpha = 0.5 + Math.sin(performance.now() / 40) * 0.3;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(e.dashVx * 90, e.dashVy * 90);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      ctx.rotate(Math.atan2(e.vy, e.vx) || e.angle);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
