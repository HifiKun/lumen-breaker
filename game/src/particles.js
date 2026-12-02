// Juice: particles, floating score texts, and trauma-based screen shake
// (game-feel skill: shake is trauma squared, decays in real time, and
// never moves a body — only the camera offset). Hit-stop is a short
// time-scale dip the Game drives; this module only holds the clock.

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count = 14, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0.45 + Math.random() * 0.35,
        age: 0,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  ring(x, y, color, count = 26) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.list.push({
        x, y,
        vx: Math.cos(a) * 320,
        vy: Math.sin(a) * 320,
        life: 0.5,
        age: 0,
        size: 3,
        color,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;   // a little gravity, so sparks arc and fall
      p.vx *= 1 - 1.6 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.age / p.life;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

export class FloatTexts {
  constructor() {
    this.list = [];
  }

  add(x, y, text, color = '#e8f6ff', big = false) {
    this.list.push({ x, y, text, color, age: 0, life: big ? 1.1 : 0.8, big });
  }

  update(dt) {
    for (const t of this.list) {
      t.age += dt;
      t.y -= 44 * dt;
    }
    this.list = this.list.filter((t) => t.age < t.life);
  }

  draw(ctx) {
    for (const t of this.list) {
      const a = 1 - t.age / t.life;
      ctx.globalAlpha = a;
      ctx.font = t.big ? '700 22px "Segoe UI", system-ui, sans-serif' : '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}

// Trauma shake: add trauma on impacts, read a small offset each frame.
// Offset uses summed sines (never per-frame random) so it reads smooth.
export class Shake {
  constructor() {
    this.trauma = 0;
    this.t = 0;
  }

  add(amount) { this.trauma = Math.min(1, this.trauma + amount); }

  update(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    this.t += dt * 30;
  }

  offset() {
    const s = this.trauma * this.trauma;
    if (s <= 0.001) return { x: 0, y: 0 };
    return {
      x: 11 * s * Math.sin(this.t * 1.7),
      y: 8 * s * Math.sin(this.t * 2.3),
    };
  }
}
