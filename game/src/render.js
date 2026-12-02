// Everything the eye sees: background, bricks, paddle, balls, power-ups,
// HUD and the four screens. Drawing is pure — it never changes state —
// so the screenshot mode can render any game state on demand.

import { VIEW, PALETTE, BRICK, POWERUP } from './config.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * VIEW.w,
        y: Math.random() * VIEW.h,
        r: 0.6 + Math.random() * 1.6,
        tw: Math.random() * Math.PI * 2,
        depth: 0.3 + Math.random() * 0.7,
      });
    }
  }

  draw(game, time) {
    const ctx = this.ctx;
    ctx.save();
    const shake = game.shake.offset();
    ctx.translate(shake.x, shake.y);
    this.drawBackground(ctx, time);
    this.drawBricks(ctx, game);
    this.drawPowerUps(ctx, game);
    this.drawLasers(ctx, game);
    this.drawPaddle(ctx, game);
    this.drawBalls(ctx, game);
    game.particles.draw(ctx);
    game.floats.draw(ctx);
    ctx.restore();
    this.drawHud(ctx, game);
    this.drawScreen(ctx, game, time);
  }

  drawBackground(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW.w + 40, VIEW.h + 40);

    // Slow-drifting nebula blobs.
    const blobs = [
      { x: 200 + 40 * Math.sin(time * 0.00006), y: 150, r: 220, c: PALETTE.nebulaA },
      { x: 780, y: 420 + 30 * Math.cos(time * 0.00005), r: 240, c: PALETTE.nebulaB },
      { x: 480, y: 560, r: 180, c: PALETTE.nebulaC },
    ];
    for (const b of blobs) {
      const rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      rg.addColorStop(0, b.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }

    for (const s of this.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.001 * s.depth + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The risk zone: a faint band over the top three brick rows. (No
    // label inside the field — the bricks cover it; the title screen
    // explains the 2x rule instead.)
    const riskTop = BRICK.top - 6;
    const riskH = 3 * (BRICK.h + BRICK.gapY) + 4;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.06)';
    ctx.fillRect(0, riskTop, VIEW.w, riskH);
  }

  drawBricks(ctx, game) {
    for (const b of game.bricks) {
      const crack = b.hp < b.maxHp;
      ctx.save();
      if (b.flash > 0) {
        ctx.globalAlpha = 0.55 + 0.45 * b.flash;
      }
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = b.color;
      roundRect(ctx, b.x, b.y, BRICK.w, BRICK.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      // Gloss line on top.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, b.x + 3, b.y + 3, BRICK.w - 6, 5, 3);
      ctx.fill();
      if (b.kind === 'hard' || b.kind === 'core') {
        ctx.strokeStyle = 'rgba(10,6,24,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 12, b.y + 6);
        ctx.lineTo(b.x + BRICK.w - 14, b.y + BRICK.h - 6);
        ctx.moveTo(b.x + BRICK.w - 12, b.y + 6);
        ctx.lineTo(b.x + 14, b.y + BRICK.h - 6);
        ctx.stroke();
      }
      if (b.kind === 'prism') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = `700 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('✦', b.x + BRICK.w / 2, b.y + BRICK.h / 2 + 5);
      }
      if (b.kind === 'core') {
        ctx.fillStyle = '#0a0618';
        ctx.font = `700 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`CORE ${b.hp}`, b.x + BRICK.w / 2, b.y + BRICK.h / 2 + 4);
      }
      if (b.kind === 'gold') {
        ctx.fillStyle = '#0a0618';
        ctx.font = `700 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('★ 200', b.x + BRICK.w / 2, b.y + BRICK.h / 2 + 4);
      }
      if (crack) {
        ctx.strokeStyle = 'rgba(10,6,24,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x + BRICK.w / 2, b.y + 4);
        ctx.lineTo(b.x + BRICK.w / 2 - 6, b.y + BRICK.h / 2);
        ctx.lineTo(b.x + BRICK.w / 2 + 4, b.y + BRICK.h - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawPowerUps(ctx, game) {
    for (const p of game.powerups) {
      const color = POWERUP.colors[p.kind];
      const bobY = p.y + Math.sin(p.bob) * 2;
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(10,6,24,0.85)';
      roundRect(ctx, p.x, bobY, p.w, p.h, 9);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      roundRect(ctx, p.x, bobY, p.w, p.h, 9);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(POWERUP.labels[p.kind], p.x + p.w / 2, bobY + p.h / 2 + 4);
      ctx.restore();
    }
  }

  drawLasers(ctx, game) {
    ctx.save();
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 10;
    for (const l of game.lasers) {
      ctx.fillRect(l.x - 2, l.y - 14, 4, 14);
    }
    ctx.restore();
  }

  drawPaddle(ctx, game) {
    const p = game.paddle;
    const squashY = p.h * (1 - 0.22 * p.squash);
    const squashW = p.w * (1 + 0.14 * p.squash);
    const x = p.cx - squashW / 2;
    const y = p.y + (p.h - squashY) / 2;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x, y + squashY);
    grad.addColorStop(0, '#67e8f9');
    grad.addColorStop(0.5, '#22d3ee');
    grad.addColorStop(1, '#0e7490');
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 18;
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, squashW, squashY, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    roundRect(ctx, x + 6, y + 2, squashW - 12, 3, 2);
    ctx.fill();
    // Laser barrels while the power-up lasts.
    if (p.laserReady) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(p.x + 6, p.y - 8, 5, 10);
      ctx.fillRect(p.x + p.w - 11, p.y - 8, 5, 10);
    }
    ctx.restore();
  }

  drawBalls(ctx, game) {
    for (const ball of game.balls) {
      // Trail: fading ghost circles.
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const a = (i / ball.trail.length) * 0.25;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#a5f3fc';
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.r * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = '#f0abfc';
      ctx.shadowBlur = 16;
      const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#f0abfc');
      g.addColorStop(1, '#c026d3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawHud(ctx, game) {
    ctx.save();
    ctx.textAlign = 'center';
    // Score, top centre, big and always visible.
    ctx.font = `800 30px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 12;
    ctx.fillText(String(game.score).padStart(6, '0'), VIEW.w / 2, 40);
    ctx.shadowBlur = 0;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('S C O R E', VIEW.w / 2, 56);

    // Combo meter under the score.
    if (game.combo > 1) {
      ctx.font = `800 16px ${FONT}`;
      ctx.fillStyle = game.combo >= 5 ? PALETTE.gold : PALETTE.magenta;
      ctx.fillText(`COMBO x${game.combo}`, VIEW.w / 2, 80);
      const w = 90 * (game.comboTimer / 6);
      ctx.fillStyle = 'rgba(232,246,255,0.2)';
      ctx.fillRect(VIEW.w / 2 - 45, 86, 90, 4);
      ctx.fillStyle = game.combo >= 5 ? PALETTE.gold : PALETTE.magenta;
      ctx.fillRect(VIEW.w / 2 - 45, 86, Math.max(0, w), 4);
    }

    // Lives, top-left corner, as little prisms.
    ctx.textAlign = 'left';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('LIVES', 14, 26);
    for (let i = 0; i < game.lives; i++) {
      const x = 16 + i * 22;
      ctx.save();
      ctx.translate(x + 7, 40);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fb7185';
      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 8;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }

    // Wave, top-right corner.
    ctx.textAlign = 'right';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('WAVE', VIEW.w - 14, 26);
    ctx.font = `800 26px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(String(game.wave), VIEW.w - 14, 52);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(game.waveName.toUpperCase(), VIEW.w - 14, 68);

    // Active power-up timers, bottom-left.
    ctx.textAlign = 'left';
    let ty = VIEW.h - 14;
    if (game.paddle.wideTimer > 0) {
      ctx.fillStyle = POWERUP.colors.wide;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`WIDE ${Math.ceil(game.paddle.wideTimer)}s`, 14, ty);
      ty -= 18;
    }
    if (game.paddle.laserReady) {
      ctx.fillStyle = POWERUP.colors.laser;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`LASER ${Math.ceil(game.paddle.laserTimer)}s — SPACE to fire`, 14, ty);
      ty -= 18;
    }
    if (game.slowTimer > 0) {
      ctx.fillStyle = POWERUP.colors.slow;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`SLOW ${Math.ceil(game.slowTimer)}s`, 14, ty);
    }
    ctx.restore();
  }

  drawScreen(ctx, game, time) {
    if (game.state === 'title') this.drawTitle(ctx, game, time);
    else if (game.state === 'paused') this.drawPaused(ctx, game);
    else if (game.state === 'waveclear') this.drawWaveClear(ctx, game);
    else if (game.state === 'gameover') this.drawGameOver(ctx, game);
    else if (game.state === 'ready') this.drawReady(ctx, game, time);
  }

  panel(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 24, 0.78)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
    ctx.restore();
  }

  drawTitle(ctx, game, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 24, 0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const pulse = 1 + 0.03 * Math.sin(time * 0.004);
    ctx.translate(VIEW.w / 2, 218);
    ctx.scale(pulse, pulse);
    ctx.textAlign = 'center';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = '#f0abfc';
    ctx.shadowColor = '#c026d3';
    ctx.shadowBlur = 30;
    ctx.fillText('LUMEN', 0, 0);
    ctx.fillStyle = PALETTE.cyan;
    ctx.shadowColor = PALETTE.cyan;
    ctx.fillText('BREAKER', 0, 66);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText('Smash the prism wall. Chase the combo. Mind the risk zone.', VIEW.w / 2, 330);
    ctx.font = `700 20px ${FONT}`;
    ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? PALETTE.gold : PALETTE.hud;
    ctx.fillText('CLICK OR PRESS SPACE TO START', VIEW.w / 2, 380);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Move: MOUSE or ← → / A D      Launch: SPACE / CLICK', VIEW.w / 2, 428);
    ctx.fillText('Laser: SPACE while LASER is active      Pause: P      Mute: M', VIEW.w / 2, 452);
    ctx.fillText('Catch falling power-ups — WIDE · MULTI · LASER · SLOW · 1UP', VIEW.w / 2, 476);
    if (game.best > 0) {
      ctx.font = `700 16px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, VIEW.w / 2, 516);
    }
    ctx.restore();
  }

  drawReady(ctx, game, time) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 14;
    const msg = game.balls.some((b) => b.stuck) ? 'SPACE / CLICK TO LAUNCH' : '';
    if (msg) ctx.fillText(msg, VIEW.w / 2, 480);
    ctx.restore();
  }

  drawPaused(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 24, 0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    this.panel(ctx, VIEW.w / 2 - 190, VIEW.h / 2 - 90, 380, 180);
    ctx.textAlign = 'center';
    ctx.font = `800 36px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 20);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Press P or click to keep playing', VIEW.w / 2, VIEW.h / 2 + 22);
    ctx.restore();
  }

  drawWaveClear(ctx, game) {
    ctx.save();
    this.panel(ctx, VIEW.w / 2 - 260, 220, 520, 180);
    ctx.textAlign = 'center';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 16;
    ctx.fillText('WAVE CLEARED!', VIEW.w / 2, 282);
    ctx.shadowBlur = 0;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`WAVE ${game.wave} BONUS  +${game.lastWaveBonus}`, VIEW.w / 2, 322);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(`Next: ${game.nextWaveName}`, VIEW.w / 2, 352);
    ctx.restore();
  }

  drawGameOver(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    this.panel(ctx, VIEW.w / 2 - 260, 150, 520, 330);
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = '#fb7185';
    ctx.shadowColor = '#fb7185';
    ctx.shadowBlur = 20;
    ctx.fillText('GAME OVER', VIEW.w / 2, 220);
    ctx.shadowBlur = 0;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('FINAL SCORE', VIEW.w / 2, 262);
    ctx.font = `800 52px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(String(game.score).padStart(6, '0'), VIEW.w / 2, 322);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`WAVE REACHED  ${game.wave}  ·  BEST COMBO  x${game.bestCombo}`, VIEW.w / 2, 356);
    if (game.score >= game.best && game.score > 0) {
      ctx.font = `800 18px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('★ NEW BEST SCORE ★', VIEW.w / 2, 392);
    } else if (game.best > 0) {
      ctx.font = `600 15px ${FONT}`;
      ctx.fillStyle = PALETTE.hudDim;
      ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, VIEW.w / 2, 392);
    }
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText('Press R or click to play again', VIEW.w / 2, 440);
    ctx.restore();
  }
}
