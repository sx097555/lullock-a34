// Soft sound, made on the spot: a low warm hum that fades as the room dims,
// and one soft chime each time a piece settles. No audio files, no network.
// The context only starts after a first gesture, so a quiet page stays quiet.
let ctx = null;
let padGain = null;
let padOscA = null;
let padOscB = null;
let started = false;

/** Start the hum after a gesture; safe to call before any gesture (it waits). */
export function ensureAudio() {
  if (started) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    padGain.connect(ctx.destination);
    padOscA = ctx.createOscillator();
    padOscA.type = 'sine';
    padOscA.frequency.value = 110;
    padOscB = ctx.createOscillator();
    padOscB.type = 'sine';
    padOscB.frequency.value = 164.81;
    const gB = ctx.createGain();
    gB.gain.value = 0.5;
    padOscA.connect(padGain);
    padOscB.connect(gB);
    gB.connect(padGain);
    padOscA.start();
    padOscB.start();
    // Fade the hum in slowly, so nothing ever starts loud.
    padGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 4);
    started = true;
  } catch {
    // No audio on this machine: the game stays silent and still plays.
    ctx = null;
  }
}

/** Dim the hum with the room: progress 0 (bright) to 1 (dark). */
export function setQuiet(progress) {
  if (!ctx || !padGain) return;
  try {
    const target = 0.05 * (1 - 0.75 * Math.max(0, Math.min(1, progress)));
    padGain.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.5);
  } catch { /* keep playing at the old level */ }
}

/** One soft chime when a piece settles: a high sine that fades in two seconds. */
export function chime() {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.1);
  } catch { /* a missed chime never breaks the game */ }
}
