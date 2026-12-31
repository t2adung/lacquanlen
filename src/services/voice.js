// Speaking instead of typing, with the recogniser built into the browser. The app never records, keeps or sends sound itself, but most browsers send it to their maker to be written down.
const Rec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const CODES = { vi: 'vi-VN', en: 'en-US' };
export const canSpeak = !!Rec;
// True only when this browser can write this language down without sending the sound anywhere.
// Only desktop Google Chrome is asked: in a Chromium without the speech service this very question takes the whole page down, and no try/catch can stop that.
const mayAsk = (nav) => !!nav?.userAgentData && !nav.userAgentData.mobile && nav.userAgentData.brands.some((b) => b.brand === 'Google Chrome');
export async function staysHere(lang, R = Rec, nav = globalThis.navigator) { if (!mayAsk(nav)) return false; try { return (await R.available({ langs: [CODES[lang]], processLocally: true })) === 'available'; } catch { return false; /* no such feature here */ } }

// say.text(words so far), say.end('' or the reason). Returns a function that stops listening.
export function listen({ lang, local, say }, R = Rec) {
  const r = new R(); let why = '';
  r.lang = CODES[lang]; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1; if (local) r.processLocally = true;
  r.onresult = (e) => say.text(Array.from(e.results, (x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim());
  r.onerror = (e) => { why = e.error; };
  r.onend = () => say.end(why);
  r.start();
  return () => r.stop();
}
