// The harvester ship: movement, aiming, firing, shields and the brief
// invulnerability after a hit. The ship always points at the mouse.

import { PLAYER, VIEW, ARENA, COLORS } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 80,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    invulnerable: 0,
    shield: false,
    magnetTimer: 0,
    overdriveTimer: 0,
    thrusting: false,
  };
}

export function updatePlayer(player, input, dt, onFire) {
  const move = input.moveVector();
  player.vx += move.x * PLAYER.accel * dt;
  player.vy += move.y * PLAYER.accel * dt;
  const drag = Math.pow(PLAYER.drag, dt * 60);
  player.vx *= drag;
  player.vy *= drag;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(ARENA.margin + player.radius, Math.min(VIEW.width - ARENA.margin - player.radius, player.x));
  player.y = Math.max(ARENA.margin + player.radius, Math.min(VIEW.height - ARENA.margin - player.radius, player.y));
  player.thrusting = move.x !== 0 || move.y !== 0;

  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);

  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.magnetTimer > 0) player.magnetTimer -= dt;
  if (player.overdriveTimer > 0) player.overdriveTimer -= dt;

  player.fireTimer -= dt;
  const cooldown = player.overdriveTimer > 0 ? PLAYER.overdriveCooldown : PLAYER.fireCooldown;
  if (input.firing() && player.fireTimer <= 0) {
    player.fireTimer = cooldown;
    onFire(player);
  }
}

export function drawPlayer(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.rotate(player.angle);

  // Engine flame when thrusting.
  if (player.thrusting) {
    const flicker = 10 + Math.random() * 8;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flicker, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a swept harvester dart.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1030';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Shield ring.
  if (player.shield) {
    ctx.strokeStyle = COLORS.playerShield;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.8 + Math.sin(time * 6) * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
