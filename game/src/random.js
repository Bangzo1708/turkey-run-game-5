// A small seeded generator (mulberry32) so a run is repeatable: the same seed always
// deals the same fences, ovens, knives and corn, which is what makes the screenshots
// deterministic and the game fair to re-run.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [min, max], from the seeded generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one entry of `list`, from the seeded generator. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
