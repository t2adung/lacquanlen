// The rhythm of "One calm minute". Pure functions: everything follows from how many milliseconds have gone by, so a slowed-down tab never drifts.
export const KINDS = {
  easy: { rounds: 6, steps: [['in', 4], ['out', 6]] },
  box: { rounds: 4, steps: [['in', 4], ['hold', 4], ['out', 4], ['rest', 4]] },
  body: { rounds: 6, steps: [['part', 10]] }, // one part of the body each round
};
const lap = (kind) => KINDS[kind].steps.reduce((n, [, s]) => n + s, 0);
export const length = (kind) => lap(kind) * KINDS[kind].rounds * 1000;
export const bar = (kind) => (kind === 'box' ? lap(kind) / 2 : lap(kind)); // seconds of one bar of music, see music.js

// round counts from 1; left: whole seconds to go in this step; open: how far the flower is open, 0 to 1.
export function at(kind, ms) {
  const { rounds, steps } = KINDS[kind], full = length(kind);
  if (ms >= full) return { phase: 'done', left: 0, round: rounds, open: 1, done: true };
  const one = lap(kind) * 1000, t = Math.max(0, ms); let into = t % one;
  for (const [phase, s] of steps) {
    if (into < s * 1000) {
      const k = (1 - Math.cos(Math.PI * into / (s * 1000))) / 2;
      return { phase, left: Math.ceil(s - into / 1000), round: Math.floor(t / one) + 1, open: { in: k, hold: 1, out: 1 - k, rest: 0, part: 0.6 }[phase], done: false };
    }
    into -= s * 1000;
  }
}

// A stopwatch that can pause. `now` is performance.now(), so changing the clock on the device does no harm.
export function watch() {
  let gone = 0, since = null;
  return {
    start(now) { if (since === null) since = now; },
    pause(now) { if (since !== null) { gone += now - since; since = null; } },
    ms: (now) => gone + (since === null ? 0 : now - since),
  };
}
