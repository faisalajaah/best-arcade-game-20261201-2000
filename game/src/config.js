// Lumen Harvest — tuning constants. One place for every number the game
// balances on, so a wave or a weapon can be retuned without hunting code.

export const VIEW = { width: 960, height: 640 };

export const ARENA = { margin: 26 };

export const PLAYER = {
  radius: 14,
  accel: 1500,
  maxSpeed: 340,
  drag: 0.86, // per-frame velocity retention at 60fps, scaled by dt
  fireCooldown: 0.16,
  overdriveCooldown: 0.07,
  bulletSpeed: 640,
  bulletRadius: 4,
  startLives: 3,
  invulnerableSeconds: 2.0,
  magnetRadius: 90,
  magnetPowerRadius: 260,
};

export const ORB = {
  radius: 9,
  basePoints: 50,
  driftSpeed: 26,
  lifeSeconds: 14,
  comboWindow: 2.5, // seconds between pickups to keep the chain alive
  chainPerStep: 4, // every 4 chained orbs raises the multiplier one step
  maxMultiplier: 8,
};

export const ENEMY = {
  mite:    { radius: 15, hp: 1, speed: 105, points: 100, color: '#ff5d73' },
  spinner: { radius: 17, hp: 2, speed: 70,  points: 150, color: '#c07bff' },
  splitter:{ radius: 26, hp: 3, speed: 48,  points: 200, color: '#ff9a3d' },
  dasher:  { radius: 14, hp: 1, speed: 90,  points: 250, color: '#3de8ff' },
};

export const POWERUP = {
  radius: 13,
  lifeSeconds: 10,
  dropChance: 0.12,
  magnetSeconds: 10,
  overdriveSeconds: 8,
};

export const WAVES = {
  intermissionSeconds: 3.0,
  spawnInterval: 0.85, // seconds between spawns inside a wave
  baseBudget: 6, // enemies in wave 1; +3 per wave
  budgetPerWave: 3,
  maxAlive: 14,
  orbTrickleSeconds: 2.2, // an ambient orb drifts in this often
};

export const SCORE = {
  nearMissPoints: 25, // times the wave number
  nearMissRadius: 46,
  waveClearBonus: 500, // times the wave number
};

export const COLORS = {
  background: '#070a1a',
  grid: 'rgba(70, 110, 220, 0.10)',
  player: '#ffd94d',
  playerShield: '#5ad1ff',
  bullet: '#ffe98a',
  enemyBullet: '#ff7ad9',
  orb: '#7dffb0',
  text: '#eaf3ff',
  dimText: '#8fb0e0',
  danger: '#ff5d73',
};
