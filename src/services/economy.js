// Seeds: the one currency. Pure functions, so they are easy to test and to move to a server later.
// Defaults only: services/config.js replaces these numbers with the approved ones.
export const RULES = { startSeeds: 10, dailySeeds: 5, spinCost: 1, jarReward: 1, jarMax: 3, challengeReward: 2, challengeMax: 3, adReward: 5, adMax: 2, hourMax: 10 };

export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function newWallet(day) {
  return { seeds: RULES.startSeeds, day, jar: 0, challenge: 0, ads: 0 };
}
// A later day brings free seeds and fresh limits. A clock set back brings nothing.
export function refill(w, day) {
  if (day <= w.day) return 0;
  Object.assign(w, { day, jar: 0, challenge: 0, ads: 0, seeds: w.seeds + RULES.dailySeeds });
  return RULES.dailySeeds;
}
export function spend(w, n = 1) {
  if (w.seeds < n) return false;
  w.seeds -= n;
  return true;
}
// Stops spam: each kind of action works hourMax times in any 60 minutes, and never twice within 800 ms.
// Returns 0 and counts the action, or the milliseconds to wait. Times in the future (clock set back) still count.
export function hold(w, kind, now = Date.now()) {
  const list = (w.hour ??= {})[kind] = (w.hour[kind] || []).filter((x) => now - x < 3600000);
  const last = list[list.length - 1];
  if (last !== undefined && now - last < 800) return Math.max(1, 800 - (now - last));
  if (list.length >= RULES.hourMax) return list[0] + 3600000 - now;
  list.push(now);
  return 0;
}
export function earn(w, kind) {
  const [amount, max, key] = { jar: [RULES.jarReward, RULES.jarMax, 'jar'], challenge: [RULES.challengeReward, RULES.challengeMax, 'challenge'], ad: [RULES.adReward, RULES.adMax, 'ads'] }[kind];
  if (w[key] >= max) return 0;
  w[key] += 1;
  w.seeds += amount;
  return amount;
}
// What the queued actions will still change in the server's wallet. price: flower id to its cost.
export function owed(ops, price) {
  const sum = { seeds: 0, jar: 0, challenge: 0, ads: 0 };
  for (const { kind, flower } of ops) {
    if (kind === 'plant') sum.seeds -= price(flower); else if (kind === 'spin') sum.seeds -= RULES.spinCost;
    else { const [amount, key] = { jar: [RULES.jarReward, 'jar'], challenge: [RULES.challengeReward, 'challenge'], ad: [RULES.adReward, 'ads'] }[kind]; sum.seeds += amount; sum[key] += 1; }
  }
  return sum;
}
