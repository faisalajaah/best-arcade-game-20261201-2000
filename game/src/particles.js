// Particles and floating score text: the juice. Explosions, engine thrust,
// pickup sparkles, shockwave rings, and the "+250" popups that tell the
// player exactly what just paid off.

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.texts = [];
  }

  spawnExplosion(x, y, color, count = 22, speed = 260) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.particles.push({
        kind: 'dot',
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
    this.particles.push({ kind: 'ring', x, y, life: 0.4, maxLife: 0.4, size: 6, color });
  }

  spawnThrust(x, y, angle) {
    this.particles.push({
      kind: 'dot',
      x, y,
      vx: Math.cos(angle + Math.PI) * 120 + (Math.random() - 0.5) * 60,
      vy: Math.sin(angle + Math.PI) * 120 + (Math.random() - 0.5) * 60,
      life: 0.28,
      maxLife: 0.28,
      size: 2.5 + Math.random() * 2,
      color: '#ff9a3d',
    });
  }

  spawnSparkle(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 90;
      this.particles.push({
        kind: 'dot',
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 1.5 + Math.random() * 2,
        color,
      });
    }
  }

  spawnText(x, y, text, color = '#eaf3ff', size = 16) {
    this.texts.push({ x, y, text, color, size, life: 1.1, maxLife: 1.1 });
  }

  update(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'dot') {
        p.vx *= 0.96;
        p.vy *= 0.96;
      } else if (p.kind === 'ring') {
        p.size += 320 * dt;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 34 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'dot') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${t.size}px "Segoe UI", Verdana, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
