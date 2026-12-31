// Three small garden games. Pure functions, `rand` is passed in. No score, no time, nothing kept.
export const FLOWERS = ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10'];
const mix = (a, rand) => { const d = [...a]; for (let i = d.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };

// Flower pairs: 12 cards, 6 pairs. Two cards that differ stay open until `settle`; nothing else turns meanwhile.
export const PAIRS = 6;
export const deal = (rand = Math.random) => { const six = mix(FLOWERS, rand).slice(0, PAIRS); return { cards: mix([...six, ...six], rand).map((id) => ({ id, up: false, ok: false })), open: [] }; };
export const found = (s) => s.cards.filter((c) => c.ok).length / 2;
export function flip(s, i) {
  const card = s.cards[i]; if (!card || card.up || s.open.length === 2) return '';
  card.up = true; s.open.push(i); if (s.open.length < 2) return 'one';
  const [a, b] = s.open.map((k) => s.cards[k]); if (a.id !== b.id) return 'miss';
  a.ok = b.ok = true; s.open = []; return found(s) === PAIRS ? 'won' : 'match';
}
export function settle(s) { if (s.open.length === 2) { for (const i of s.open) s.cards[i].up = false; s.open = []; } }

// Follow the flowers: four flowers that also differ in shape. The way is drawn once, so a wrong tap shows the same one again.
export const PATH = ['F01', 'F04', 'F06', 'F09'], FIRST = 3, LAST = 8;
export function way(rand = Math.random) {
  const seq = [];
  while (seq.length < LAST) { const n = seq.length, out = n > 1 && seq[n - 1] === seq[n - 2] ? seq[n - 1] : -1, free = [0, 1, 2, 3].filter((k) => k !== out); seq.push(free[Math.floor(rand() * free.length)]); }
  return { seq, len: FIRST, at: 0 };
}
export function step(s, i) {
  if (s.seq[s.at] !== i) { s.at = 0; return 'again'; }
  s.at += 1; if (s.at < s.len) return 'next';
  s.at = 0; if (s.len === LAST) return 'won';
  s.len += 1; return 'grow';
}

// Odd flower out: [columns, rows, pairs of flowers]. Later pairs look more alike, but never differ only in a shade that is hard to tell apart.
export const ROUNDS = [[3, 3, [['F01', 'F04'], ['F06', 'F02']]], [4, 4, [['F02', 'F08'], ['F01', 'F05']]], [4, 4, [['F03', 'F06'], ['F05', 'F10']]], [5, 4, [['F04', 'F08'], ['F06', 'F10']]], [5, 5, [['F05', 'F09']]]];
export function odd(round, rand = Math.random) {
  const [cols, rows, twos] = ROUNDS[round], [a, b] = mix(twos[Math.floor(rand() * twos.length)], rand), at = Math.floor(rand() * cols * rows);
  return { cols, rows, at, ids: Array.from({ length: cols * rows }, (_, i) => (i === at ? b : a)) };
}
