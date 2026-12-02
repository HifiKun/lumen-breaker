// LUMEN BREAKER — tuning constants and palette.
// One place for every number the game balances on, so a wave or a feel
// tweak never means hunting through the simulation.

export const VIEW = { w: 960, h: 640 };

export const PALETTE = {
  bgTop: '#0a0618',
  bgBottom: '#12082e',
  nebulaA: 'rgba(124, 58, 237, 0.20)',
  nebulaB: 'rgba(34, 211, 238, 0.14)',
  nebulaC: 'rgba(244, 114, 182, 0.12)',
  hud: '#e8f6ff',
  hudDim: '#8fa8c8',
  gold: '#fbbf24',
  cyan: '#22d3ee',
  magenta: '#f472b6',
  violet: '#a78bfa',
  lime: '#a3e635',
  danger: '#fb7185',
};

export const PADDLE = {
  w: 110,
  h: 14,
  y: 600,
  speed: 640,          // px per second, keyboard
  wideW: 160,
  wideSeconds: 12,
  laserSeconds: 10,
  maxBounce: 1.05,     // radians off vertical at the paddle edge
};

export const BALL = {
  r: 8,
  baseSpeed: 380,
  maxSpeed: 640,
  speedPerWave: 22,
  launchSpeed: 360,
};

export const BRICK = {
  w: 72,
  h: 26,
  gapX: 8,
  gapY: 10,
  top: 96,
  left: 40,
  cols: 11,
};

// Points per brick kind. Bricks in the top three rows pay double:
// the risk zone — the ball is farthest from the paddle up there.
export const POINTS = {
  normal: 50,
  hard: 120,
  prism: 150,
  core: 300,
  gold: 200,
  riskZoneBonus: 2,
  waveClear: 250,
};

export const COMBO = {
  max: 8,              // x1 .. x8
  decaySeconds: 6,     // combo resets if no brick is hit for this long
};

export const LIVES = { start: 3, max: 5 };

export const POWERUP = {
  fallSpeed: 150,
  width: 34,
  height: 18,
  dropChance: 0.16,    // chance a broken brick drops one
  kinds: ['wide', 'multi', 'laser', 'slow', 'life'],
  weights: { wide: 3, multi: 3, laser: 2, slow: 2, life: 1 },
  colors: { wide: '#22d3ee', multi: '#f472b6', laser: '#fbbf24', slow: '#a3e635', life: '#fb7185' },
  labels: { wide: 'WIDE', multi: 'MULTI', laser: 'LASER', slow: 'SLOW', life: '1UP' },
};

export const WAVES = {
  // Sawtooth pacing: teach (1), develop (2-3), rest-ish breather (4 is wide
  // and forgiving), spike (5), climax (6), then the patterns cycle harder.
  patterns: ['rows', 'diamond', 'fortress', 'arch', 'spiral', 'core-ring'],
  ballSpeedPerCycle: 18,
  brickHpPerCycle: 0,  // brick hp stays authored; speed is the escalator
};
