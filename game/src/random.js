// A tiny seeded RNG (mulberry32) so screenshot mode and wave layouts are
// reproducible from one number, while normal play seeds from the clock.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, table) {
  // table: { key: weight, ... } — returns one key, weighted.
  let total = 0;
  for (const key of Object.keys(table)) total += table[key];
  let roll = rng() * total;
  for (const key of Object.keys(table)) {
    roll -= table[key];
    if (roll <= 0) return key;
  }
  return Object.keys(table)[0];
}

export function shuffle(rng, array) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
