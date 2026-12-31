// "Kind to myself": how someone feels, and three small things for it. Pure functions; what is chosen stays on the screen only.
export const FEELS = ['tired', 'busy', 'alone', 'hard', 'low', 'fine'];
export const SHORT = 60; // the short name has to fit the box in the garden
const str = (v, max = 400) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const words = (w) => Array.isArray(w) && w.length === 3 && str(w[0]) && str(w[1]) && str(w[2], SHORT);
// Kept out of checkConfig on purpose: a missing or broken list must not throw away the quotes, flowers and rules beside it.
export const careOk = (c) => Array.isArray(c) && c.every((x) => str(x?.id) && FEELS.includes(x.feel) && words(x.vi) && words(x.en)) && FEELS.every((f) => c.some((x) => x.feel === f));
// Words half typed in the garden stay as they are.
export const seedDraft = (draft, short) => (draft.trim() ? draft : short);
