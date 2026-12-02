// Lumen orbs and power-ups: the things worth risking a life for. Orbs drift,
// get pulled toward the ship when close, and chain into a score multiplier.
// Power-ups drop from kills: SHIELD, MAGNET, OVERDRIVE and the screen-clearing NOVA.

import { ORB, POWERUP, VIEW, ARENA, COLORS } from './config.js';
import { range, pick } from './rng.js';

export function spawnOrb(rng, x, y) {
  const angle = rng() * Math.PI * 2;
  return {
    kind: 'orb',
    x, y,
    vx: Math.cos(angle) * ORB.driftSpeed,
    vy: Math.sin(angle) * ORB.driftSpeed,
    radius: ORB.radius,
    life: ORB.lifeSeconds,
    pulse: rng() * Math.PI * 2,
  };
}

export function spawnAmbientOrb(rng) {
  return spawnOrb(rng, range(rng, 80, VIEW.width - 80), range(rng, 80, VIEW.height - 80));
}

export function spawnPowerup(rng, x, y) {
  return {
    kind: 'powerup',
    type: pick(rng, ['shield', 'magnet', 'overdrive', 'nova']),
    x, y,
    vx: 0, vy: 24,
    radius: POWERUP.radius,
    life: POWERUP.lifeSeconds,
    pulse: 0,
  };
}

export function updatePickups(orbs, powerups, player, dt, magnetRadius) {
  for (const o of orbs) {
    o.life -= dt;
    o.pulse += dt * 5;
    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < magnetRadius) {
      const pull = 900 * (1 - d / magnetRadius) + 120;
      o.vx += (dx / d) * pull * dt;
      o.vy += (dy / d) * pull * dt;
    }
    o.vx *= 0.985;
    o.vy *= 0.985;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.x = Math.max(ARENA.margin + 8, Math.min(VIEW.width - ARENA.margin - 8, o.x));
    o.y = Math.max(ARENA.margin + 8, Math.min(VIEW.height - ARENA.margin - 8, o.y));
  }
  for (const p of powerups) {
    p.life -= dt;
    p.pulse += dt * 5;
    p.y += p.vy * dt;
    if (p.y > VIEW.height - ARENA.margin - 10) p.vy = -Math.abs(p.vy) * 0.6;
    if (p.y < ARENA.margin + 10) p.vy = Math.abs(p.vy);
  }
  return {
    orbs: orbs.filter((o) => o.life > 0),
    powerups: powerups.filter((p) => p.life > 0),
  };
}

const POWERUP_STYLE = {
  shield: { color: '#5ad1ff', label: 'S' },
  magnet: { color: '#ff8ad8', label: 'M' },
  overdrive: { color: '#ff9a3d', label: 'O' },
  nova: { color: '#ffffff', label: 'N' },
};

export function drawPickups(ctx, orbs, powerups, time) {
  for (const o of orbs) {
    const blink = o.life < 3 ? (Math.floor(time * 6) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    const r = o.radius + Math.sin(o.pulse) * 1.5;
    ctx.fillStyle = COLORS.orb;
    ctx.shadowColor = COLORS.orb;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafff2';
    ctx.beginPath();
    ctx.arc(o.x, o.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const p of powerups) {
    const style = POWERUP_STYLE[p.type];
    const blink = p.life < 3 ? (Math.floor(time * 6) % 2 === 0 ? 0.4 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.sin(p.pulse * 0.5) * 0.25);
    ctx.fillStyle = '#0a1030';
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = style.color;
    ctx.shadowBlur = 10;
    const s = p.radius + 3;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = style.color;
    ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.label, 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
}
