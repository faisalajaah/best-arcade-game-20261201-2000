// Lumen Harvest — bootstrap: canvas, fixed-step loop, and the ?shot= hook
// that stages a deterministic scene for screenshots (?shot=menu | play |
// cover | end, with an optional ?seed=). No network, no build step.

import { VIEW } from './config.js';
import { Game } from './game.js';
import { render } from './render.js';
import { createRng } from './rng.js';
import { spawnEnemy } from './enemies.js';
import { spawnOrb, spawnAmbientOrb } from './pickups.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
// Debug handle so an automated play-test can read score, wave and lives.
window.__lumenGame = game;

function stageShot(shot, seed) {
  game.rng = createRng(seed);
  if (shot === 'menu') {
    game.state = 'menu';
    return;
  }
  if (shot === 'end') {
    // A finished run: wave 6, a real final score, game over screen.
    game.state = 'playing';
    game.startGame();
    game.score = 12840;
    game.wave = 6;
    game.kills = 87;
    game.orbsCollected = 142;
    game.nearMisses = 11;
    game.lives = 1;
    game.best = 9000;
    game.newBest = true;
    game.banner = '';
    game.bannerTimer = 0;
    game.endGame('a dasher');
    return;
  }
  // play / cover: a live wave-3 fight with a full HUD, deterministic.
  game.state = 'playing';
  game.startGame();
  game.score = shot === 'cover' ? 4860 : 3120;
  game.wave = 3;
  game.waves.wave = 3;
  game.chain = 9;
  game.multiplier = 3;
  game.comboTimer = 1.8;
  game.lives = 3;
  const types = ['mite', 'mite', 'spinner', 'splitter', 'dasher', 'mite', 'spinner'];
  for (const t of types) {
    const e = spawnEnemy(game.rng, t, 3);
    game.enemies.push(e);
  }
  for (let i = 0; i < 7; i++) game.orbs.push(spawnAmbientOrb(game.rng));
  game.orbs.push(spawnOrb(game.rng, game.player.x + 120, game.player.y - 60));
  game.player.x = VIEW.width / 2 - 60;
  game.player.y = VIEW.height / 2 + 40;
  game.banner = '';
  game.bannerTimer = 0;
  // Let one frame of physics settle so nothing overlaps the player.
  game.update(0.05);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed')) || 7;
  stageShot(shot, seed);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  game.frame(dt);
  render(game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
