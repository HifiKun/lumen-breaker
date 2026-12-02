// Wave layouts, authored as little pictures: one character per brick.
//   n normal (1 hp)   h hard (2 hp)   p prism (splits the ball on break)
//   c core (3 hp)     g gold (bonus)  . empty
// Rows are coloured top-down through the rainbow, so every wave reads
// as its own skyline. Pacing is a sawtooth: teach, develop, breather,
// spike, climax, then the cycle repeats one step faster.

export const WAVE_PATTERNS = [
  {
    name: 'First Light',
    rows: [
      '...........',
      '.nnnnnnnnn.',
      '.nnnnnnnnn.',
      '..nnnnnnn..',
      '...........',
    ],
  },
  {
    name: 'Prism Diamond',
    rows: [
      '.....n.....',
      '....nnn....',
      '...nnpnn...',
      '..nnppnnn..',
      '.nnhnnnhnn.',
      '..nnnnnnn..',
      '...nnnnn...',
    ],
  },
  {
    name: 'The Fortress',
    rows: [
      'hhhhhhhhhhh',
      'h.........h',
      'h..ccccc..h',
      'h..cgggc..h',
      'h..ccccc..h',
      'h.........h',
      'hhhhhhhhhhh',
    ],
  },
  {
    name: 'Rainbow Arch',
    rows: [
      '....nnn....',
      '...nnnnn...',
      '..nnnnnnn..',
      '.nnnpppnnn.',
      '.nnnnnnnnn.',
      'nnnnnnnnnnn',
    ],
  },
  {
    name: 'Spiral Core',
    rows: [
      'nnnnnnnnnnn',
      'n.........n',
      'n.hhhhhhh.n',
      'n.h.....h.n',
      'n.h.ccc.h.n',
      'n.h.cgc.h.n',
      'n.h.ccc.h.n',
      'n.h.....h.n',
      'n.hhhhhhh.n',
      'n.........n',
      'nnnnnnnnnnn',
    ],
  },
  {
    name: 'Core Ring',
    rows: [
      '.....c.....',
      '....ccc....',
      '...ccccc...',
      '..ccgggpc..',
      '..ccgpgcc..',
      '..ccggg cc..'.replace(' ', ''),
      '...ccccc...',
      '....ccc....',
      '.....c.....',
      '.nnnnnnnnn.',
      'nnnnnnnnnnn',
    ],
  },
];

const KIND_HP = { n: 1, h: 2, p: 1, c: 3, g: 1 };
const KIND_NAME = { n: 'normal', h: 'hard', p: 'prism', c: 'core', g: 'gold' };

// Row colours, top-down: hot at the top (the risk zone), cool at the bottom.
export const ROW_COLORS = [
  '#fb7185', '#f472b6', '#c084fc', '#a78bfa', '#818cf8',
  '#60a5fa', '#22d3ee', '#34d399', '#a3e635', '#facc15', '#fb923c',
];

// Build one wave's brick specs: { col, row, kind, hp, x, y }.
// `cycle` counts how many times the pattern list has repeated; later
// cycles sprinkle extra hard bricks so the game keeps escalating.
export function buildWave(waveNumber, rng, brickSize) {
  const pattern = WAVE_PATTERNS[(waveNumber - 1) % WAVE_PATTERNS.length];
  const cycle = Math.floor((waveNumber - 1) / WAVE_PATTERNS.length);
  const bricks = [];
  pattern.rows.forEach((line, row) => {
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.' || ch === ' ') continue;
      let kind = KIND_NAME[ch];
      let hp = KIND_HP[ch];
      if (cycle > 0 && kind === 'normal' && rng() < 0.12 * cycle) {
        kind = 'hard';
        hp = 2;
      }
      bricks.push({
        col, row, kind, hp, maxHp: hp,
        x: brickSize.left + col * (brickSize.w + brickSize.gapX),
        y: brickSize.top + row * (brickSize.h + brickSize.gapY),
        color: ROW_COLORS[row % ROW_COLORS.length],
        flash: 0,
      });
    }
  });
  return { name: pattern.name, bricks };
}

export function waveCount() { return WAVE_PATTERNS.length; }
