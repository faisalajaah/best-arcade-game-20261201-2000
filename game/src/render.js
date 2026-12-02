// Lumen Harvest — everything the player sees. The starfield, the arena, the
// entities, and every screen: menu, pause, game over, and the HUD that never
// leaves the frame — score at the top, lives in the top-left corner, wave in
// the top-right, combo bar under the score.

import { VIEW, ARENA, COLORS, ORB } from './config.js';
import { drawPlayer } from './player.js';
import { drawEnemies } from './enemies.js';
import { drawPickups } from './pickups.js';

function drawBackground(ctx, game) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Parallax starfield, drifting slowly downward.
  for (const s of game.stars) {
    const y = (s.y + game.time * 6 * s.depth) % VIEW.height;
    const twinkle = 0.55 + Math.sin(game.time * 2 + s.twinkle) * 0.45;
    ctx.globalAlpha = twinkle * (0.4 + s.depth * 0.6);
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Arena grid and border.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = ARENA.margin; x <= VIEW.width - ARENA.margin; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.margin);
    ctx.lineTo(x, VIEW.height - ARENA.margin);
    ctx.stroke();
  }
  for (let y = ARENA.margin; y <= VIEW.height - ARENA.margin; y += 48) {
    ctx.beginPath();
    ctx.moveTo(ARENA.margin, y);
    ctx.lineTo(VIEW.width - ARENA.margin, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#2a3f7d';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.margin, ARENA.margin, VIEW.width - ARENA.margin * 2, VIEW.height - ARENA.margin * 2);
}

function drawHud(ctx, game) {
  const pad = 12;
  ctx.textBaseline = 'alphabetic';

  // Lives: little ships in the top-left corner.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('LIVES', pad, 26);
  for (let i = 0; i < Math.max(0, game.lives); i++) {
    const x = pad + 8 + i * 26;
    const y = 44;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x, y - 7);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x, y + 7);
    ctx.closePath();
    ctx.fill();
  }
  if (game.player.shield) {
    ctx.fillStyle = '#5ad1ff';
    ctx.font = 'bold 12px "Segoe UI", Verdana, sans-serif';
    ctx.fillText('SHIELD', pad, 66);
  }

  // Score: big, centred at the top.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 36);
  ctx.font = 'bold 11px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('SCORE', VIEW.width / 2, 52);

  // Combo bar under the score.
  if (game.chain > 0) {
    const barW = 150;
    const frac = game.comboTimer / ORB.comboWindow;
    ctx.fillStyle = 'rgba(125, 255, 176, 0.25)';
    ctx.fillRect(VIEW.width / 2 - barW / 2, 60, barW, 6);
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(VIEW.width / 2 - barW / 2, 60, barW * frac, 6);
    ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`CHAIN x${game.multiplier}  (${game.chain})`, VIEW.width / 2, 82);
  }

  // Wave: top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('WAVE', VIEW.width - pad, 26);
  ctx.font = 'bold 30px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.wave), VIEW.width - pad, 56);

  // Active power-up timers, under the wave.
  let ty = 78;
  ctx.font = 'bold 12px "Segoe UI", Verdana, sans-serif';
  if (game.player.magnetTimer > 0) {
    ctx.fillStyle = '#ff8ad8';
    ctx.fillText(`MAGNET ${Math.ceil(game.player.magnetTimer)}s`, VIEW.width - pad, ty);
    ty += 16;
  }
  if (game.player.overdriveTimer > 0) {
    ctx.fillStyle = '#ff9a3d';
    ctx.fillText(`OVERDRIVE ${Math.ceil(game.player.overdriveTimer)}s`, VIEW.width - pad, ty);
    ty += 16;
  }

  // Best score, bottom-left, small.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}`, pad, VIEW.height - 10);

  // Wave banner, centre screen (playing only — never over the game-over panel).
  if (game.bannerTimer > 0 && game.banner && game.state === 'playing') {
    const alpha = Math.min(1, game.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Segoe UI", Verdana, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.shadowColor = '#3d7bff';
    ctx.shadowBlur = 24;
    ctx.fillText(game.banner, VIEW.width / 2, VIEW.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.82)';
  ctx.strokeStyle = '#2a3f7d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawMenu(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 330, 108, 660, 424);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 58px "Segoe UI", Verdana, sans-serif';
  ctx.shadowColor = '#2aff8a';
  ctx.shadowBlur = 28;
  ctx.fillText('LUMEN HARVEST', VIEW.width / 2, 178);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dimText;
  ctx.font = 'bold 16px "Segoe UI", Verdana, sans-serif';
  ctx.fillText('A HARVESTER ARCADE GAME IN THE EMBER REEF', VIEW.width / 2, 206);

  ctx.fillStyle = COLORS.text;
  ctx.font = '16px "Segoe UI", Verdana, sans-serif';
  const lines = [
    'Fly the harvester. Blast void mites, gather lumen orbs,',
    'chain pickups into a x8 combo — and never let one touch you.',
    '',
    'WASD / arrows — fly      Mouse — aim      Click / Space — fire',
    'P — pause      M — mute      R — restart',
    '',
    'Near misses pay. Splitters split. Dashers telegraph — dodge the line.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 248 + i * 26);
  });

  if (game.best > 0) {
    ctx.fillStyle = '#ffe98a';
    ctx.font = 'bold 16px "Segoe UI", Verdana, sans-serif';
    ctx.fillText(`BEST SCORE  ${game.best}`, VIEW.width / 2, 436);
  }

  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 22px "Segoe UI", Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 496);
  }
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 220, VIEW.height / 2 - 90, 440, 180);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 40px "Segoe UI", Verdana, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 18);
  ctx.font = '16px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('P or Esc — resume      R — restart from scratch', VIEW.width / 2, VIEW.height / 2 + 22);
  ctx.fillText(game.sound.muted ? 'Sound: MUTED  (M to unmute)' : 'Sound: ON  (M to mute)', VIEW.width / 2, VIEW.height / 2 + 48);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(20, 4, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 300, 110, 600, 420);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 52px "Segoe UI", Verdana, sans-serif';
  ctx.shadowColor = '#ff2a4d';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW.width / 2, 176);
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.dimText;
  ctx.font = '16px "Segoe UI", Verdana, sans-serif';
  if (game.deathCause) ctx.fillText(`Taken down by ${game.deathCause}.`, VIEW.width / 2, 206);

  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 15px "Segoe UI", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 252);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 56px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(String(game.score), VIEW.width / 2, 314);

  if (game.newBest) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 18px "Segoe UI", Verdana, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', VIEW.width / 2, 344);
  }

  ctx.fillStyle = COLORS.text;
  ctx.font = '16px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(
    `Wave ${game.wave}  ·  ${game.kills} void mites destroyed  ·  ${game.orbsCollected} orbs harvested  ·  ${game.nearMisses} near misses`,
    VIEW.width / 2, 386,
  );
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`Best score  ${game.best}`, VIEW.width / 2, 414);

  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 20px "Segoe UI", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 484);
  }
}

export function render(game) {
  const ctx = game.ctx;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game);

  if (game.state === 'menu') {
    drawPickups(ctx, game.orbs, game.powerups, game.time);
    drawMenu(ctx, game);
  } else {
    drawPickups(ctx, game.orbs, game.powerups, game.time);
    drawEnemies(ctx, game.enemies);
    // Enemy bullets: magenta orbs, easy to spot against the dark field.
    for (const b of game.enemyBullets) {
      ctx.fillStyle = '#ff7ad9';
      ctx.shadowColor = '#ff7ad9';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    // Player bullets: bright streaks along their flight.
    for (const b of game.bullets) {
      ctx.strokeStyle = '#ffe98a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (game.state !== 'gameover') drawPlayer(ctx, game.player, game.time);
    game.particles.draw(ctx);
    drawHud(ctx, game);
    if (game.state === 'paused') drawPaused(ctx, game);
    if (game.state === 'gameover') drawGameOver(ctx, game);
  }
  ctx.restore();

  // Damage vignette while invulnerable after a hit.
  if (game.state === 'playing' && game.player.invulnerable > 0.4 && game.lives < 3) {
    ctx.fillStyle = `rgba(255, 40, 70, ${0.05 + 0.05 * Math.sin(game.time * 10)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
