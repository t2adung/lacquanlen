// The wheel: which challenge comes next, and the one free swap. No storage and no screen here, so it is easy to test.
// `s` below is anything with a deck and a turn, normally the store. turn: the open challenge, the one swapped away ('' for none), finished or not.
export const noTurn = () => ({ id: '', out: '', done: true });
export const isTurn = (t) => typeof t?.id === 'string' && typeof t.out === 'string' && typeof t.done === 'boolean';

// Like a shuffled deck, dealt from the front: no challenge returns until all have been played. Codes in `avoid` go last after a shuffle.
export function draw(deck, ids, avoid = [], rand = Math.random) {
  let d = deck.filter((id) => ids.includes(id)), at = d.findIndex((id) => !avoid.includes(id)); // an older deck held numbers: none of them count
  if (at < 0) {
    d = [...ids];
    for (let i = d.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    d = [...d.filter((id) => !avoid.includes(id)), ...d.filter((id) => avoid.includes(id))]; at = 0;
  }
  const [id] = d.splice(at, 1);
  return { id, deck: d };
}
function deal(s, ids, avoid, rand) { const { id, deck } = draw(s.deck, ids, avoid, rand); s.deck = deck; return id; }

export const isOpen = (turn) => !!turn.id && !turn.done;
export const canSwap = (turn) => isOpen(turn) && !turn.out;
export function newTurn(s, ids, rand) { s.turn = { id: deal(s, ids, [s.turn.id, s.turn.out], rand), out: '', done: false }; }
export function swap(s, ids, rand) {
  if (!canSwap(s.turn)) return false;
  const out = s.turn.id; s.turn = { id: deal(s, ids, [out], rand), out, done: false };
  return true;
}
// True only the first time, so one challenge is never rewarded twice.
export function endTurn(turn) { if (!isOpen(turn)) return false; turn.done = true; return true; }
// The open challenge is gone from newer content: deal another one. A swap already used stays used.
export function keepKnown(s, ids, rand) { if (isOpen(s.turn) && !ids.includes(s.turn.id)) s.turn = { ...s.turn, id: deal(s, ids, [s.turn.out], rand) }; }
