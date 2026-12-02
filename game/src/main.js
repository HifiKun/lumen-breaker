// Boot: size the canvas for the device pixel ratio, wire input, audio
// and the game together, and run the fixed-step loop. In screenshot
// mode (`?shot=...`) the game is posed once and rendered a few frames
// so particles and trails settle — no loop needed beyond that.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  canvas.style.width = `${VIEW.w}px`;
  canvas.style.height = `${VIEW.h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || Date.now() % 2147483647);

const input = new Input(canvas);
const sfx = new Sfx();
const game = new Game(input, sfx, seed);
const renderer = new Renderer(ctx);

// Screenshot mode: pose the state, step it a few frames so the trail
// and particles look alive, draw once, and stop. The page signals
// readiness with `window.__shotReady = true` for the screenshot tool.
// A debug handle for automated playtests only (`?debug`): lets a test
// read the live state and steer the paddle. Never used by the game.
if (params.has('debug')) window.__lumen = game;

if (params.has('shot')) {
  applyShot(game, params);
  for (let i = 0; i < 10; i++) {
    game.particles.update(1 / 60);
    game.floats.update(1 / 60);
  }
  renderer.draw(game, performance.now());
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (input.anyGesture) sfx.ensure();
    if (input.wasPressed('KeyM')) {
      input.consume('KeyM');
      sfx.ensure();
      sfx.toggleMute();
    }
    game.update(dt);
    renderer.draw(game, now);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
