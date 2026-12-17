'use strict';

/**
 * Lightweight pooled particle & shockwave ring system for beam sparks and receptor bursts.
 */
class ParticleSystem {
  constructor(maxParticles) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.rings = [];
    this.reducedMotion = false;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
    if (this.reducedMotion) {
      this.clear();
    }
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
  }

  spawn(x, y, color, count = 4, speed = 75, life = 0.38) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        color,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 2,
      });
    }
  }

  spawnRing(x, y, color, maxRadius = 70, life = 0.45) {
    if (this.reducedMotion) return;
    if (this.rings.length >= 24) {
      this.rings.shift();
    }
    this.rings.push({
      x,
      y,
      color,
      maxRadius,
      life,
      maxLife: life,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        const last = this.rings.length - 1;
        if (i !== last) this.rings[i] = this.rings[last];
        this.rings.pop();
      }
    }
  }

  render(ctx) {
    if (this.particles.length === 0 && this.rings.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const progress = 1 - Math.max(0, r.life / r.maxLife);
      const eased = 1 - Math.pow(1 - progress, 3);
      ctx.globalAlpha = Math.max(0, (1 - progress) * 0.8);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + (r.maxRadius - 8) * eased, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
