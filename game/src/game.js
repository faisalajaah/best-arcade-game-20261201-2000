// Lumen Harvest — the game itself: state machine (menu / playing / paused /
// game over), scoring, combos, near-misses, collisions, and the reason for
// every death. Rendering lives in render.js; this file only decides.

import { VIEW, PLAYER, ORB, ENEMY, POWERUP, WAVES, SCORE } from './config.js';
import { createRng, randomSeed } from './rng.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { ParticleSystem } from './particles.js';
import { createPlayer, updatePlayer } from './player.js';
import { updateEnemies } from './enemies.js';
import { spawnOrb, spawnAmbientOrb, spawnPowerup, updatePickups } from './pickups.js';
import { WaveDirector } from './waves.js';

const BEST_KEY = 'lumen-harvest-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.rng = createRng(randomSeed());
    this.waves = new WaveDirector();
    this.state = 'menu'; // menu | playing | paused | gameover
    this.time = 0;
    this.shake = 0;
    this.resetRun();
    this.best = this.loadBest();
    this.stars = this.buildStars();
  }

  loadBest() {
    try {
      const v = Number(window.localStorage.getItem(BEST_KEY));
      return Number.isFinite(v) ? v : 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // Storage unavailable (private mode, hosted sandbox): best score is session-only.
    }
  }

  buildStars() {
    const stars = [];
    const rng = createRng(1337);
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: rng() * VIEW.width,
        y: rng() * VIEW.height,
        size: 0.6 + rng() * 1.8,
        depth: 0.2 + rng() * 0.8,
        twinkle: rng() * Math.PI * 2,
      });
    }
    return stars;
  }

  resetRun() {
    this.player = createPlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.orbs = [];
    this.powerups = [];
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.wave = 0;
    this.chain = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.kills = 0;
    this.orbsCollected = 0;
    this.nearMisses = 0;
    this.orbTimer = 1.5;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
  }

  startGame() {
    this.resetRun();
    this.state = 'playing';
    this.sound.ensure();
    this.sound.startMusic();
    this.nextWave();
  }

  nextWave() {
    this.wave += 1;
    this.waves.startWave(this.wave, this.rng);
    this.banner = `WAVE ${this.wave}`;
    this.bannerTimer = 2.2;
    this.sound.waveStart();
  }

  addScore(points, x, y, label) {
    this.score += points;
    if (x !== undefined) {
      this.particles.spawnText(x, y, `+${points}`, '#ffe98a', 15);
      if (label) this.particles.spawnText(x, y - 20, label, '#7dffb0', 13);
    }
  }

  collectOrb(orb) {
    this.chain += 1;
    this.comboTimer = ORB.comboWindow;
    this.multiplier = Math.min(ORB.maxMultiplier, 1 + Math.floor(this.chain / ORB.chainPerStep));
    const points = ORB.basePoints * this.multiplier;
    this.orbsCollected += 1;
    this.addScore(points, orb.x, orb.y, this.multiplier > 1 ? `x${this.multiplier} CHAIN` : '');
    this.particles.spawnSparkle(orb.x, orb.y, '#7dffb0');
    this.sound.pickup(this.chain);
  }

  applyPowerup(powerup) {
    const p = this.player;
    if (powerup.type === 'shield') {
      p.shield = true;
      this.particles.spawnText(p.x, p.y - 26, 'SHIELD UP', '#5ad1ff', 15);
    } else if (powerup.type === 'magnet') {
      p.magnetTimer = POWERUP.magnetSeconds;
      this.particles.spawnText(p.x, p.y - 26, 'MAGNET 10s', '#ff8ad8', 15);
    } else if (powerup.type === 'overdrive') {
      p.overdriveTimer = POWERUP.overdriveSeconds;
      this.particles.spawnText(p.x, p.y - 26, 'OVERDRIVE!', '#ff9a3d', 15);
    } else if (powerup.type === 'nova') {
      this.detonateNova();
    }
    this.sound.powerup();
  }

  detonateNova() {
    // The NOVA clears the screen at half points each: a panic button worth saving.
    let total = 0;
    for (const e of this.enemies) {
      total += Math.floor(e.points / 2);
      this.particles.spawnExplosion(e.x, e.y, e.color, 14, 200);
    }
    this.enemies = [];
    this.enemyBullets = [];
    this.addScore(total, this.player.x, this.player.y - 30, 'NOVA!');
    this.particles.spawnExplosion(this.player.x, this.player.y, '#ffffff', 30, 320);
    this.sound.explode();
    this.shake = 10;
  }

  damagePlayer(source) {
    const p = this.player;
    if (p.invulnerable > 0 || this.state !== 'playing') return;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      this.particles.spawnExplosion(p.x, p.y, '#5ad1ff', 18, 220);
      this.particles.spawnText(p.x, p.y - 28, 'SHIELD DOWN', '#5ad1ff', 15);
      this.sound.playerHit();
      this.shake = 6;
      return;
    }
    this.lives -= 1;
    this.chain = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.particles.spawnExplosion(p.x, p.y, '#ffd94d', 30, 300);
    this.sound.playerHit();
    this.shake = 12;
    if (this.lives <= 0) {
      this.endGame(source);
    } else {
      p.invulnerable = PLAYER.invulnerableSeconds;
      p.x = VIEW.width / 2;
      p.y = VIEW.height / 2 + 80;
      p.vx = 0;
      p.vy = 0;
    }
  }

  endGame(source) {
    this.state = 'gameover';
    this.deathCause = source;
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
      this.newBest = true;
    } else {
      this.newBest = false;
    }
    this.sound.gameOver();
    this.sound.stopMusic();
  }

  fireBullet(player) {
    const spread = player.overdriveTimer > 0 ? 0 : 0;
    const angle = player.angle + spread;
    this.bullets.push({
      x: player.x + Math.cos(angle) * 20,
      y: player.y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * PLAYER.bulletSpeed + player.vx * 0.4,
      vy: Math.sin(angle) * PLAYER.bulletSpeed + player.vy * 0.4,
      radius: PLAYER.bulletRadius,
      life: 0.9,
    });
    this.sound.shoot();
  }

  enemyShoot(e, dx, dy) {
    this.enemyBullets.push({
      x: e.x, y: e.y,
      vx: dx * 210,
      vy: dy * 210,
      radius: 5,
      life: 4,
    });
    this.sound.enemyShoot();
  }

  killEnemy(e, index) {
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.addScore(e.points, e.x, e.y);
    this.particles.spawnExplosion(e.x, e.y, e.color, 24, 260);
    this.sound.explode();
    // Splitters crack open into two mites.
    if (e.type === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const mite = {
          ...e,
          id: e.id * 100 + i,
          type: 'mite',
          radius: ENEMY.mite.radius,
          hp: 1,
          speed: ENEMY.mite.speed * 1.15,
          points: ENEMY.mite.points,
          color: ENEMY.mite.color,
          x: e.x + (i === 0 ? -18 : 18),
          y: e.y,
          vx: i === 0 ? -80 : 80,
          vy: -40,
          dashState: 'stalk',
          dashTimer: 1.5,
          flash: 0,
          nearMissed: false,
        };
        this.enemies.push(mite);
      }
    }
    // Kills drop orbs, sometimes a power-up.
    const orbCount = e.type === 'splitter' ? 3 : e.type === 'spinner' ? 2 : 1;
    for (let i = 0; i < orbCount; i++) {
      this.orbs.push(spawnOrb(this.rng, e.x + (this.rng() - 0.5) * 30, e.y + (this.rng() - 0.5) * 30));
    }
    if (this.rng() < POWERUP.dropChance) {
      this.powerups.push(spawnPowerup(this.rng, e.x, e.y));
    }
  }

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    this.particles.update(dt);

    // Mute works on every screen, not just mid-game.
    if (this.input.wasPressed('KeyM')) {
      this.sound.toggleMute();
    }

    if (this.state === 'menu') {
      // A slow ambient drift behind the title: orbs wander, nothing shoots.
      this.orbTimer -= dt;
      if (this.orbTimer <= 0) {
        this.orbTimer = 1.2;
        this.orbs.push(spawnAmbientOrb(this.rng));
        if (this.orbs.length > 8) this.orbs.shift();
      }
      const kept = updatePickups(this.orbs, this.powerups, this.player, dt, 0);
      this.orbs = kept.orbs;
      this.powerups = kept.powerups;
      if (this.input.wasPressed('Enter') || this.input.wasPressed('Space') || this.input.wasPressed('MouseDown')) {
        this.startGame();
      }
      return;
    }

    if (this.state === 'paused') {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state = 'playing';
      }
      return;
    }

    if (this.state === 'gameover') {
      if (this.input.wasPressed('KeyR') || this.input.wasPressed('Enter') || this.input.wasPressed('MouseDown')) {
        this.startGame();
      }
      return;
    }

    // ---- playing ----
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.state = 'paused';
      this.input.endFrame();
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.chain = 0;
        this.multiplier = 1;
      }
    }

    updatePlayer(this.player, this.input, dt, (p) => this.fireBullet(p));
    if (this.player.thrusting && Math.random() < 0.6) {
      this.particles.spawnThrust(
        this.player.x - Math.cos(this.player.angle) * 14,
        this.player.y - Math.sin(this.player.angle) * 14,
        this.player.angle,
      );
    }

    // Ambient orbs trickle in so the chain never starves.
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.orbTimer = WAVES.orbTrickleSeconds;
      this.orbs.push(spawnAmbientOrb(this.rng));
    }

    const spawned = this.waves.update(dt, this.rng, this.enemies.length);
    this.enemies.push(...spawned);
    this.enemyBullets = updateEnemies(this.enemies, this.enemyBullets, this.player, dt, this.time,
      (e, dx, dy) => this.enemyShoot(e, dx, dy));

    const magnetRadius = this.player.magnetTimer > 0 ? PLAYER.magnetPowerRadius : PLAYER.magnetRadius;
    const kept = updatePickups(this.orbs, this.powerups, this.player, dt, magnetRadius);
    this.orbs = kept.orbs;
    this.powerups = kept.powerups;

    // Bullets fly and hit enemies.
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0 && b.x > 0 && b.x < VIEW.width && b.y > 0 && b.y < VIEW.height);
    for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
      const b = this.bullets[bi];
      for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
        const e = this.enemies[ei];
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < e.radius + b.radius) {
          this.bullets.splice(bi, 1);
          e.hp -= 1;
          e.flash = 0.12;
          this.particles.spawnSparkle(b.x, b.y, '#ffe98a');
          if (e.hp <= 0) this.killEnemy(e, ei);
          break;
        }
      }
    }

    // Enemies and their bullets hit the player; close passes pay a near-miss.
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < e.radius + p.radius) {
        this.damagePlayer(`a ${e.type}`);
        if (this.state !== 'playing') return;
        this.enemies.splice(i, 1);
        this.particles.spawnExplosion(e.x, e.y, e.color, 16, 200);
      } else if (!e.nearMissed && d < e.radius + p.radius + SCORE.nearMissRadius && d > e.radius + p.radius + 6) {
        e.nearMissed = true;
        this.nearMisses += 1;
        const points = SCORE.nearMissPoints * this.wave;
        this.addScore(points, p.x, p.y - 30, 'NEAR MISS');
        this.sound.nearMiss();
      }
    }
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (Math.hypot(b.x - p.x, b.y - p.y) < b.radius + p.radius) {
        this.enemyBullets.splice(i, 1);
        this.damagePlayer('a void bolt');
        if (this.state !== 'playing') return;
      }
    }

    // Orbs and power-ups are collected on touch.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (Math.hypot(o.x - p.x, o.y - p.y) < o.radius + p.radius + 4) {
        this.orbs.splice(i, 1);
        this.collectOrb(o);
      }
    }
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pw = this.powerups[i];
      if (Math.hypot(pw.x - p.x, pw.y - p.y) < pw.radius + p.radius + 4) {
        this.powerups.splice(i, 1);
        this.applyPowerup(pw);
      }
    }

    // Wave cleared: bonus, breather, next wave.
    if (this.waves.isCleared(this.enemies.length)) {
      const bonus = SCORE.waveClearBonus * this.wave;
      this.addScore(bonus, VIEW.width / 2, VIEW.height / 2 - 60, `WAVE ${this.wave} CLEAR`);
      this.sound.waveClear();
      this.waves.beginIntermission(WAVES.intermissionSeconds);
      this.banner = `WAVE ${this.wave} CLEAR  +${bonus}`;
      this.bannerTimer = WAVES.intermissionSeconds;
    } else if (this.waves.intermissionDone() && this.state === 'playing') {
      this.nextWave();
    }
  }

  frame(dt) {
    this.update(dt);
    this.input.endFrame();
  }
}
