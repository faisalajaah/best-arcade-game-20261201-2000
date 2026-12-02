// Wave director: builds each wave's spawn queue from the wave number, feeds
// enemies in over time, and calls back when the wave is cleared so the game
// can pay the bonus and open the next one.

import { WAVES } from './config.js';
import { pickWaveType, spawnEnemy } from './enemies.js';

export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.betweenWaves = 0;
    this.active = false;
  }

  startWave(wave, rng) {
    this.wave = wave;
    const budget = WAVES.baseBudget + (wave - 1) * WAVES.budgetPerWave;
    this.queue = [];
    for (let i = 0; i < budget; i++) {
      this.queue.push(pickWaveType(rng, wave));
    }
    this.spawnTimer = 0.4;
    this.active = true;
    this.betweenWaves = 0;
  }

  beginIntermission(seconds) {
    this.active = false;
    this.betweenWaves = seconds;
  }

  /** Spawns queued enemies while the wave runs. Returns the ones spawned. */
  update(dt, rng, aliveCount) {
    const spawned = [];
    if (!this.active) {
      if (this.betweenWaves > 0) this.betweenWaves -= dt;
      return spawned;
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.queue.length > 0 && aliveCount + spawned.length < WAVES.maxAlive) {
      const type = this.queue.shift();
      spawned.push(spawnEnemy(rng, type, this.wave));
      this.spawnTimer = WAVES.spawnInterval;
    }
    return spawned;
  }

  isCleared(aliveCount) {
    return this.active && this.queue.length === 0 && aliveCount === 0;
  }

  intermissionDone() {
    return !this.active && this.betweenWaves <= 0;
  }
}
