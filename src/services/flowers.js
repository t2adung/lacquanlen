// Flowers and levels. Pure functions. `list` is config.flowers: the order in the list is the level.
export const BED = 1000;
const models = ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10'];
// Flower id to its shape in gardenField.js. An unknown id is drawn as the first flower.
export const modelOf = (id) => Math.max(0, models.indexOf(id));

// A made-up garden for the postcard of a note, new each time: 3 to 6 kinds, 40 to 300 flowers, seen a little from the left or the right (further round, the grass would run out).
export function randomGarden(rand = Math.random) {
  const pick = (n) => Math.min(n - 1, Math.floor(rand() * n)), all = models.map((_, i) => i), some = Array.from({ length: 3 + pick(4) }, () => all.splice(pick(all.length), 1)[0]);
  const kinds = [...some, ...Array.from({ length: 40 + pick(261) - some.length }, () => some[pick(some.length)])];
  return { kinds, yaw: Math.round((rand() * 0.24 - 0.12) * 100) / 100 };
}

// Climbs from the level already reached, so a level is never lost, even when `need` grows later.
export function levelOf(flowers, list, was = 1) {
  let n = was;
  while (n < list.length && list[n - 1].need != null && (flowers[list[n - 1].id] || 0) >= list[n - 1].need) n += 1;
  return n;
}
export const isOpen = (id, level, list) => list.slice(0, level).some((f) => f.id === id);
export function progress(flowers, level, list) {
  const { id, need } = list[Math.min(level, list.length) - 1];
  return { id, have: flowers[id] || 0, need };
}
// Returns null and changes nothing when the flower is still locked. A full garden is put away before the next flower.
export function plantFlower(s, id, list, day) {
  if (!isOpen(id, s.level, list)) return null;
  const archived = s.bed.length >= BED, was = s.level;
  if (archived) { s.past.push({ d: day, bed: s.bed }); s.bed = []; }
  s.bed.push(id); s.flowers[id] = (s.flowers[id] || 0) + 1;
  s.level = levelOf(s.flowers, list, was);
  return { opened: s.level > was ? list[s.level - 1].id : '', archived };
}

// Version 1 only counted patches. Each becomes one flower, filling the levels in order; each rare flower becomes one more.
export function migrate(old, list) {
  const { planted, rare, ...rest } = old, all = [], flowers = {};
  let left = Number.isInteger(planted) && planted > 0 ? planted : 0;
  list.forEach((f, i) => { const n = f.need == null || i === list.length - 1 ? left : Math.min(left, f.need); for (let k = 0; k < n; k++) all.push(f.id); left -= n; });
  models.slice(6).forEach((id, i) => { if (rare?.[i] === true) all.push(id); });
  all.forEach((id) => { flowers[id] = (flowers[id] || 0) + 1; });
  const past = []; while (all.length > BED) past.push({ d: old.wallet?.day || '', bed: all.splice(0, BED) });
  return { ...structuredClone(rest), v: 2, flowers, level: levelOf(flowers, list), bed: all, past };
}
