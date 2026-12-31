// Soft music for "One calm minute", made by the browser itself: no file, no download, nothing sent. Written for this app, so no rights to clear.
// Each bar is one breath (or half of a slow one): the chord swells while breathing in and sinks while breathing out, with a few bell notes over it.
const hz = (n) => 440 * 2 ** ((n - 69) / 12); // from a MIDI note
const CHORDS = [[48, 55, 64, 67], [45, 52, 60, 67], [41, 53, 60, 69], [43, 55, 62, 71]]; // C, Am7, F, G
const BELLS = [[[0.12, 76], [0.45, 79], [0.7, 74]], [[0.15, 72], [0.5, 76], [0.75, 69]], [[0.1, 77], [0.42, 72], [0.72, 69]], [[0.14, 74], [0.48, 79], [0.76, 71]]]; // [when in the bar, note]

// Everything that sounds from `from` to `full` seconds: { at, long, note, kind }. The last bar is always the first chord, so it ends at rest.
export function score(bar, full, from = 0) {
  const out = [], last = Math.ceil(full / bar) - 1;
  for (let i = 0; i <= last; i++) {
    const c = i === last ? 0 : i % CHORDS.length, t = i * bar;
    if (t + bar > from) for (const note of CHORDS[c]) out.push({ at: Math.max(t, from), long: t + bar - Math.max(t, from), note, kind: 'pad' });
    for (const [k, note] of BELLS[c]) if (t + k * bar >= from) out.push({ at: t + k * bar, long: 4, note, kind: 'bell' });
  }
  return out;
}

// Puts the score into an audio context, starting at `begin`. Also used by the check that listens for clipping.
export function perform(ctx, to, notes, begin, from) {
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 1400; tone.connect(to);
  // A small echo gives the bells some room.
  const echo = ctx.createDelay(1), back = ctx.createGain(); echo.delayTime.value = 0.42; back.gain.value = 0.35; echo.connect(back).connect(echo); echo.connect(to);
  for (const { at, long, note, kind } of notes) {
    const t = begin + at - from, vol = ctx.createGain(), end = kind === 'pad' ? t + long + 2.5 : t + long;
    vol.gain.setValueAtTime(0.0001, t);
    if (kind === 'pad') { vol.gain.linearRampToValueAtTime(0.055, t + long * 0.4); vol.gain.linearRampToValueAtTime(0.022, t + long); vol.gain.linearRampToValueAtTime(0, end); vol.connect(tone); }
    else { vol.gain.linearRampToValueAtTime(0.045, t + 0.03); vol.gain.exponentialRampToValueAtTime(0.0001, end); vol.connect(to); vol.connect(echo); }
    for (const cents of kind === 'pad' ? [-4, 4] : [0]) { const o = ctx.createOscillator(); o.type = kind === 'pad' ? 'triangle' : 'sine'; o.frequency.value = hz(note); o.detune.value = cents; o.connect(vol); o.start(t); o.stop(end); }
  }
}

const quiet = { hold() {}, go() {}, end() {} };
// Must be called from a press, or the browser keeps it silent. A browser without sound gets a tune that does nothing.
export function play(bar, full, from = 0, Audio = globalThis.AudioContext || globalThis.webkitAudioContext) {
  if (!Audio) return quiet;
  let ctx; try { ctx = new Audio(); } catch { return quiet; }
  const out = ctx.createGain(), wait = (s, job) => setTimeout(job, s * 1000), hush = (v, s) => { const { gain } = out, now = ctx.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(v, now, s / 4); };
  let timer = 0, over = false; const calm = (p) => p?.catch?.(() => {});
  out.gain.value = 0; out.connect(ctx.destination); hush(1, 1);
  perform(ctx, out, score(bar, full, from), ctx.currentTime + 0.05, from); calm(ctx.resume());
  return {
    hold() { if (over) return; hush(0, 0.2); clearTimeout(timer); timer = wait(0.25, () => calm(ctx.suspend())); },
    go() { if (over) return; clearTimeout(timer); calm(ctx.resume()); hush(1, 0.6); },
    end(s = 0.6) { if (over) return; over = true; clearTimeout(timer); hush(0, s); wait(s + 0.2, () => calm(ctx.close())); },
  };
}
