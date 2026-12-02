// LUMEN BREAKER — the simulation. One Game owns the state machine,
// the collisions, the scoring and the waves; the Renderer only draws it.
// States: title → ready → playing ⇄ paused → waveclear → ready …
// and playing → gameover → (R / click) → ready.

import { VIEW, PADDLE, BALL, BRICK, POINTS, COMBO, LIVES, POWERUP } from './config.js';
import { buildWave, waveCount } from './levels.js';
import { Paddle, Ball, PowerUp, circleHitsBrick, brickBounceSide } from './entities.js';
import { Particles, FloatTexts, Shake } from './particles.js';
import { makeRng, pickWeighted } from './random.js';

export class Game {
  constructor(input, sfx, seed = (Math.random() * 1e9) | 0) {
    this.input = input;
    this.sfx = sfx;
    this.rng = makeRng(seed);
    this.paddle = new Paddle();
    this.particles = new Particles();
    this.floats = new FloatTexts();
    this.shake = new Shake();
    this.balls = [];
    this.bricks = [];
    this.powerups = [];
    this.lasers = [];
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.lives = LIVES.start;
    this.wave = 1;
    this.waveName = '';
    this.nextWaveName = '';
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.slowTimer = 0;
    this.hitStop = 0;      // seconds of frozen time left (real time)
    this.waveClearTimer = 0;
    this.lastWaveBonus = 0;
    this.time = 0;
    this.loadBest();
    this.startWave(1, true);
  }

  loadBest() {
    try {
      this.best = Number(window.localStorage.getItem('lumen-breaker-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('lumen-breaker-best', String(this.best));
    } catch { /* private mode: best score just lives for the session */ }
  }

  ballSpeed() {
    const cycle = Math.floor((this.wave - 1) / waveCount());
    return Math.min(
      BALL.maxSpeed,
      BALL.baseSpeed + (this.wave - 1) * BALL.speedPerWave + cycle * 18,
    );
  }

  startWave(n, first = false) {
    this.wave = n;
    const built = buildWave(n, this.rng, BRICK);
    this.waveName = built.name;
    this.bricks = built.bricks;
    const next = buildWave(n + 1, makeRng(n + 1), BRICK);
    this.nextWaveName = next.name;
    this.powerups = [];
    this.lasers = [];
    if (!first) {
      this.paddle.reset();
      this.balls = [Ball.fresh(this.paddle, this.ballSpeed())];
    } else {
      this.balls = [Ball.fresh(this.paddle, this.ballSpeed())];
    }
  }

  resetRun() {
    this.score = 0;
    this.lives = LIVES.start;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.slowTimer = 0;
    this.hitStop = 0;
    this.paddle = new Paddle();
    this.startWave(1, true);
    this.state = 'ready';
  }

  // ---- scoring ---------------------------------------------------------
  addScore(base, x, y, riskZone) {
    const mult = Math.max(1, this.combo);
    const value = base * mult * (riskZone ? POINTS.riskZoneBonus : 1);
    this.score += value;
    this.floats.add(x, y, `+${value}${mult > 1 ? `  x${mult}` : ''}`, mult >= 5 ? '#fbbf24' : '#e8f6ff', mult >= 5);
    return value;
  }

  bumpCombo() {
    this.combo = Math.min(COMBO.max, this.combo + 1);
    this.comboTimer = COMBO.decaySeconds;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
  }

  // ---- main update -----------------------------------------------------
  update(rawDt) {
    this.time += rawDt * 1000;
    // Hit-stop freezes the simulation but not the shake decay.
    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      this.shake.update(rawDt);
      return;
    }
    const dt = Math.min(rawDt, 1 / 30);
    const scaled = this.slowTimer > 0 ? dt * 0.55 : dt;
    if (this.slowTimer > 0) this.slowTimer -= dt;

    this.shake.update(rawDt);
    this.particles.update(scaled);
    this.floats.update(scaled);
    for (const b of this.bricks) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 5);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    switch (this.state) {
      case 'title': this.updateTitle(); break;
      case 'ready': this.updateReady(scaled); break;
      case 'playing': this.updatePlaying(scaled); break;
      case 'waveclear': this.updateWaveClear(dt); break;
      case 'paused': break;
      case 'gameover': this.updateGameOver(); break;
    }
  }

  updateTitle() {
    this.paddle.update(1 / 60, 0, VIEW.w / 2 + Math.sin(this.time * 0.001) * 160);
    if (this.input.wasPressed('Space') || this.input.wasPressed('Enter') || this.input.wasPressed('MouseClick')) {
      this.input.consume('Space');
      this.input.consume('Enter');
      this.input.consume('MouseClick');
      this.sfx.ensure();
      this.sfx.startMusic();
      this.resetRun();
      this.sfx.launch();
    }
  }

  updateReady(dt) {
    const move = (this.input.right() ? 1 : 0) - (this.input.left() ? 1 : 0);
    this.paddle.update(dt, move, this.input.mouseX);
    for (const ball of this.balls) {
      if (ball.stuck) {
        ball.x = this.paddle.cx;
        ball.y = this.paddle.y - ball.r - 1;
      }
    }
    if (this.input.wasPressed('Space') || this.input.wasPressed('MouseClick')) {
      this.input.consume('Space');
      this.input.consume('MouseClick');
      this.sfx.ensure();
      for (const ball of this.balls) if (ball.stuck) ball.launch(-0.3 + this.rng() * 0.2);
      this.sfx.launch();
      this.state = 'playing';
    }
    if (this.input.wasPressed('KeyP')) { this.input.consume('KeyP'); this.state = 'paused'; }
  }

  updatePlaying(dt) {
    const move = (this.input.right() ? 1 : 0) - (this.input.left() ? 1 : 0);
    this.paddle.update(dt, move, this.input.mouseX);

    if (this.input.wasPressed('KeyP')) {
      this.input.consume('KeyP');
      this.state = 'paused';
      return;
    }
    if (this.input.wasPressed('Space') || this.input.wasPressed('MouseClick')) {
      this.input.consume('Space');
      this.input.consume('MouseClick');
      if (this.paddle.laserReady) this.fireLaser();
    }

    for (const ball of this.balls) ball.update(dt);
    this.collideWalls();
    this.collidePaddle();
    this.collideBricks();
    this.updateLasers(dt);
    this.updatePowerUps(dt);

    // A ball that falls past the paddle is gone; lose a life when the
    // last one goes. The reason for the death is always visible: the
    // ball drops, the screen shakes, the life counter drops.
    this.balls = this.balls.filter((b) => b.y - b.r < VIEW.h + 40);
    if (this.balls.length === 0) this.loseLife();

    if (this.bricks.length === 0 && this.state === 'playing') this.clearWave();
  }

  updateWaveClear(dt) {
    this.particles.update(dt);
    this.waveClearTimer -= dt;
    if (this.waveClearTimer <= 0) {
      this.startWave(this.wave + 1);
      this.state = 'ready';
    }
  }

  updateGameOver() {
    if (this.input.wasPressed('KeyR') || this.input.wasPressed('MouseClick') || this.input.wasPressed('Space')) {
      this.input.consume('KeyR');
      this.input.consume('MouseClick');
      this.input.consume('Space');
      this.resetRun();
    }
  }

  // ---- collisions ------------------------------------------------------
  collideWalls() {
    for (const ball of this.balls) {
      if (ball.stuck) continue;
      if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); this.sfx.wall(); }
      if (ball.x + ball.r > VIEW.w) { ball.x = VIEW.w - ball.r; ball.vx = -Math.abs(ball.vx); this.sfx.wall(); }
      if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); this.sfx.wall(); }
    }
  }

  collidePaddle() {
    for (const ball of this.balls) {
      if (ball.stuck || ball.vy <= 0) continue;
      if (
        ball.y + ball.r >= this.paddle.y &&
        ball.y - ball.r <= this.paddle.y + this.paddle.h &&
        ball.x >= this.paddle.x - ball.r &&
        ball.x <= this.paddle.x + this.paddle.w + ball.r
      ) {
        ball.y = this.paddle.y - ball.r;
        this.paddle.bounce(ball);
        this.combo = 0;   // a paddle touch ends the combo: risk pays, safety resets
        this.sfx.paddle();
      }
    }
  }

  collideBricks() {
    for (const ball of this.balls) {
      if (ball.stuck) continue;
      for (let i = this.bricks.length - 1; i >= 0; i--) {
        const brick = this.bricks[i];
        if (!circleHitsBrick(ball, brick, BRICK)) continue;
        const side = brickBounceSide(ball, brick, BRICK);
        if (side === 'x') ball.vx = -ball.vx;
        else ball.vy = -ball.vy;
        brick.hp -= 1;
        brick.flash = 1;
        this.bumpCombo();
        if (brick.hp <= 0) this.breakBrick(brick, i, ball);
        else this.sfx.brick(this.combo);
        break; // one brick per ball per frame keeps the bounce honest
      }
    }
  }

  breakBrick(brick, index, ball) {
    const cx = brick.x + BRICK.w / 2;
    const cy = brick.y + BRICK.h / 2;
    this.bricks.splice(index, 1);
    const riskZone = brick.row < 3;
    const base = POINTS[brick.kind] ?? POINTS.normal;
    this.addScore(base, cx, cy, riskZone);
    this.particles.burst(cx, cy, brick.color, brick.kind === 'core' ? 30 : 14);
    if (brick.kind === 'core') {
      this.particles.ring(cx, cy, '#fbbf24');
      this.shake.add(0.7);
      this.hitStop = 0.09;   // a beat of frozen time on the big one
      this.sfx.coreBreak();
    } else if (brick.kind === 'prism') {
      this.splitBall(ball);
      this.shake.add(0.25);
      this.sfx.brick(this.combo);
    } else {
      this.shake.add(0.12);
      this.sfx.brick(this.combo);
    }
    this.maybeDropPowerUp(cx, cy);
  }

  splitBall(fromBall) {
    // A prism brick splits the ball: two balls, mirrored angles, same
    // speed — the reward for aiming at the rarest brick.
    const speed = fromBall.speed;
    const a = Math.atan2(fromBall.vy, fromBall.vx);
    for (const da of [-0.5, 0.5]) {
      const b = new Ball(fromBall.x, fromBall.y, 0, 0, speed);
      b.stuck = false;
      b.vx = Math.cos(a + da) * speed;
      b.vy = Math.sin(a + da) * speed;
      this.balls.push(b);
    }
    this.floats.add(fromBall.x, fromBall.y - 20, 'SPLIT!', '#f472b6', true);
  }

  maybeDropPowerUp(x, y) {
    if (this.rng() > POWERUP.dropChance) return;
    const kind = pickWeighted(this.rng, POWERUP.weights);
    this.powerups.push(new PowerUp(x - POWERUP.width / 2, y, kind));
  }

  updatePowerUps(dt) {
    for (const p of this.powerups) {
      p.update(dt);
      if (!p.dead && p.caughtBy(this.paddle)) {
        p.dead = true;
        this.applyPowerUp(p.kind);
      }
    }
    this.powerups = this.powerups.filter((p) => !p.dead);
  }

  applyPowerUp(kind) {
    const cx = this.paddle.cx;
    if (kind === 'wide') {
      this.paddle.setWide(PADDLE.wideSeconds);
      this.floats.add(cx, this.paddle.y - 24, 'WIDE PADDLE!', POWERUP.colors.wide, true);
    } else if (kind === 'multi') {
      const base = this.balls[0] ?? Ball.fresh(this.paddle, this.ballSpeed());
      for (const da of [-0.6, 0.6]) {
        const b = new Ball(base.x, base.y, 0, 0, base.speed);
        b.stuck = false;
        const a = Math.atan2(base.vy, base.vx);
        b.vx = Math.cos(a + da) * base.speed;
        b.vy = Math.sin(a + da) * base.speed;
        this.balls.push(b);
      }
      this.floats.add(cx, this.paddle.y - 24, 'MULTI-BALL!', POWERUP.colors.multi, true);
    } else if (kind === 'laser') {
      this.paddle.setLaser(PADDLE.laserSeconds);
      this.floats.add(cx, this.paddle.y - 24, 'LASER! SPACE TO FIRE', POWERUP.colors.laser, true);
    } else if (kind === 'slow') {
      this.slowTimer = 8;
      for (const b of this.balls) {
        b.speed = Math.max(BALL.baseSpeed * 0.7, b.speed * 0.7);
        const s = Math.hypot(b.vx, b.vy) || 1;
        b.vx = (b.vx / s) * b.speed;
        b.vy = (b.vy / s) * b.speed;
      }
      this.floats.add(cx, this.paddle.y - 24, 'SLOW-MO!', POWERUP.colors.slow, true);
    } else if (kind === 'life') {
      this.lives = Math.min(LIVES.max, this.lives + 1);
      this.floats.add(cx, this.paddle.y - 24, 'EXTRA LIFE!', POWERUP.colors.life, true);
    }
    this.particles.burst(cx, this.paddle.y - 10, POWERUP.colors[kind], 12);
    this.sfx.powerup();
  }

  fireLaser() {
    const p = this.paddle;
    this.lasers.push({ x: p.x + 8, y: p.y - 8, vy: -720 });
    this.lasers.push({ x: p.x + p.w - 8, y: p.y - 8, vy: -720 });
    this.sfx.laser();
  }

  updateLasers(dt) {
    for (const l of this.lasers) {
      l.y += l.vy * dt;
      for (let i = this.bricks.length - 1; i >= 0; i--) {
        const b = this.bricks[i];
        if (l.x >= b.x && l.x <= b.x + BRICK.w && l.y >= b.y && l.y <= b.y + BRICK.h) {
          b.hp -= 1;
          b.flash = 1;
          this.bumpCombo();
          if (b.hp <= 0) this.breakBrick(b, i, this.balls[0] ?? Ball.fresh(this.paddle, this.ballSpeed()));
          l.y = -100;
          break;
        }
      }
    }
    this.lasers = this.lasers.filter((l) => l.y > -20);
    if (this.bricks.length === 0 && this.state === 'playing') this.clearWave();
  }

  loseLife() {
    this.lives -= 1;
    this.combo = 0;
    this.shake.add(0.8);
    this.sfx.loseLife();
    this.particles.burst(this.paddle.cx, this.paddle.y, '#fb7185', 26);
    if (this.lives <= 0) {
      this.state = 'gameover';
      if (this.score > this.best) this.best = this.score;
      this.saveBest();
      this.sfx.gameOver();
      this.sfx.stopMusic();
      return;
    }
    this.balls = [Ball.fresh(this.paddle, this.ballSpeed())];
    this.state = 'ready';
  }

  clearWave() {
    this.lastWaveBonus = POINTS.waveClear * this.wave;
    this.score += this.lastWaveBonus;
    this.state = 'waveclear';
    this.waveClearTimer = 2.4;
    this.sfx.waveClear();
    this.particles.ring(VIEW.w / 2, 300, '#fbbf24', 40);
  }
}
