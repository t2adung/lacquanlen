// Returns '' when the config is safe to use, otherwise the reason. Shared by the app and the import script.
const str = (v) => typeof v === 'string' && v.length > 0 && v.length <= 400;
const int = (v) => Number.isInteger(v) && v >= 0;
const economy = ['startSeeds', 'dailySeeds', 'spinCost', 'jarReward', 'jarMax', 'challengeReward', 'challengeMax', 'adReward', 'adMax'];
export function checkConfig(c) {
  if (c?.schema !== 1 || !str(c.version)) return 'schema';
  if (!Array.isArray(c.quotes) || !c.quotes.length || !c.quotes.every((q) => str(q.id) && str(q.vi) && str(q.en))) return 'quotes';
  if (!Array.isArray(c.challenges) || c.challenges.length < 8 || !c.challenges.every((t) => str(t.id) && [t.vi, t.en].every((p) => Array.isArray(p) && str(p[0]) && typeof p[1] === 'string') && (t.how === undefined || [t.how?.vi, t.how?.en].every((s) => Array.isArray(s) && s.length && s.every(str))))) return 'challenges (cần ít nhất 8)';
  if (!Array.isArray(c.flowers) || !c.flowers.length || !c.flowers.every((f) => str(f.id) && str(f.vi) && str(f.en) && int(f.price) && (f.need == null || (int(f.need) && f.need > 0)))) return 'flowers';
  if (c.economy?.hourMax !== undefined && !(int(c.economy.hourMax) && c.economy.hourMax > 0)) return 'economy.hourMax';
  const miss = economy.find((k) => !int(c.economy?.[k]));
  return miss ? `economy.${miss}` : '';
}
