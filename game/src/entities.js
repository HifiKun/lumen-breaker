// The moving pieces: paddle, ball, brick and power-up. Each one only
// knows how to move and how to answer "did I touch that?" — the Game
// owns scoring, waves and the rules that connect them.

import { PADDLE, BALL, POWERUP, VIEW } from './config.js';

export class Paddle {
  constructor() {
    this.reset();
    this.laserTimer = 0;
    this.wideTimer = 0;
  }

  reset() {
    this.w = PADDLE.w;
    this.x = (VIEW.w - this.w) / 2;
    this.y = PADDLE.y;
    this.h = PADDLE.h;
    this.targetX = this.x;
    this.squash = 0;   // 1 right after a ball hit, decays to 0
  }

  get cx() { return this.x + this.w / 2; }

  setWide(seconds) {
    this.w = PADDLE.wideW;
    this.wideTimer = seconds;
    this.x = Math.min(Math.max(this.x, 0), VIEW.w - this.w);
  }

  setLaser(seconds) { this.laserTimer = seconds; }

  get laserReady() { return this.laserTimer > 0; }

  update(dt, move, mouseX) {
    // Mouse wins when it moved; keyboard nudges the target otherwise.
    if (mouseX !== null && mouseX !== undefined) {
      this.targetX = mouseX - this.w / 2;
    } else if (move !== 0) {
      this.targetX += move * PADDLE.speed * dt;
    }
    this.targetX = Math.max(0, Math.min(VIEW.w - this.w, this.targetX));
    // Ease toward the target: snappy but never teleporting.
    const dx = this.targetX - this.x;
    this.x += dx * Math.min(1, dt * 22);
    if (Math.abs(dx) < 0.5) this.x = this.targetX;
    this.squash = Math.max(0, this.squash - dt * 6);
    if (this.wideTimer > 0) {
      this.wideTimer -= dt;
      if (this.wideTimer <= 0) {
        this.w = PADDLE.w;
        this.x = Math.min(Math.max(this.x, 0), VIEW.w - this.w);
      }
    }
    if (this.laserTimer > 0) this.laserTimer -= dt;
  }

  // Bounce angle from where the ball lands on the paddle: centre is
  // straight up, the edge is nearly horizontal. Returns the new velocity.
  bounce(ball) {
    const rel = Math.max(-1, Math.min(1, (ball.x - this.cx) / (this.w / 2)));
    const angle = rel * PADDLE.maxBounce;
    const speed = Math.min(ball.speed + 4, BALL.maxSpeed);
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    ball.speed = speed;
    this.squash = 1;
  }
}

export class Ball {
  constructor(x, y, vx, vy, speed) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.speed = speed;
    this.r = BALL.r;
    this.trail = [];   // past positions, for the motion trail
    this.stuck = true; // glued to the paddle until launch
  }

  static fresh(paddle, speed) {
    return new Ball(paddle.cx, paddle.y - BALL.r - 1, 0, -speed, speed);
  }

  launch(angle = -0.35) {
    this.stuck = false;
    this.vx = Math.sin(angle) * this.speed;
    this.vy = -Math.cos(angle) * this.speed;
  }

  update(dt) {
    if (this.stuck) return;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.shift();
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Keep the angle honest: a nearly-horizontal ball stalls the game,
    // so nudge it back toward a playable slope.
    const minVy = this.speed * 0.25;
    if (Math.abs(this.vy) < minVy) {
      this.vy = (this.vy < 0 ? -1 : 1) * minVy;
      const s = Math.hypot(this.vx, this.vy);
      this.vx = (this.vx / s) * this.speed;
      this.vy = (this.vy / s) * this.speed;
    }
  }
}

// A brick is a plain data object from levels.js; this helper answers
// the one question the collision code asks: did this circle hit it?
export function circleHitsBrick(ball, brick, size) {
  const bx = brick.x;
  const by = brick.y;
  const bw = size.w;
  const bh = size.h;
  const cx = Math.max(bx, Math.min(ball.x, bx + bw));
  const cy = Math.max(by, Math.min(ball.y, by + bh));
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  return dx * dx + dy * dy <= ball.r * ball.r;
}

// Which side the ball came from, so the bounce looks right.
export function brickBounceSide(ball, brick, size) {
  const prevX = ball.x - ball.vx * 0.016;
  const prevY = ball.y - ball.vy * 0.016;
  const wasLeft = prevX < brick.x;
  const wasRight = prevX > brick.x + size.w;
  const wasAbove = prevY < brick.y;
  const wasBelow = prevY > brick.y + size.h;
  if ((wasLeft || wasRight) && !wasAbove && !wasBelow) return 'x';
  return 'y';
}

export class PowerUp {
  constructor(x, y, kind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.w = POWERUP.width;
    this.h = POWERUP.height;
    this.vy = POWERUP.fallSpeed;
    this.dead = false;
    this.bob = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.bob += dt * 6;
    if (this.y > VIEW.h + 30) this.dead = true;
  }

  caughtBy(paddle) {
    return (
      this.y + this.h >= paddle.y &&
      this.y <= paddle.y + paddle.h &&
      this.x + this.w >= paddle.x &&
      this.x <= paddle.x + paddle.w
    );
  }
}
