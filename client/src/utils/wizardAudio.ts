/**
 * Lightweight, zero-dependency Web Audio API synthesizer for subtle
 * wizarding chimes, Lumos sparkles, and parchment unfurl tones.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/** Mystical rising celesta arpeggio when unfurling the Marauder's Guide */
export function playUnfurlChime(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // E minor9 / Lydian shimmer (E5, G5, B5, D6, F#6)
  const notes = [659.25, 783.99, 987.77, 1174.66, 1479.98];
  notes.forEach((freq, i) => {
    playTone(ctx, freq, i * 0.075, 0.75, 0.045, 'triangle');
    playTone(ctx, freq * 2, i * 0.075 + 0.01, 0.45, 0.014, 'sine');
  });
}

/** Soft crystalline bell shimmer when turning a chapter */
export function playChapterChime(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.45, 0.032, 'sine');
  playTone(ctx, 1318.51, 0.06, 0.52, 0.026, 'triangle');
}

/** Delicate wand-spark twinkle on click or mini-spell cast */
export function playSparkTwinkle(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const base = 1100 + Math.random() * 450;
  playTone(ctx, base, 0, 0.22, 0.022, 'sine');
  playTone(ctx, base * 1.5, 0.035, 0.28, 0.015, 'triangle');
}

/** Warm descending closure chord for "Mischief Managed" */
export function playMischiefManaged(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [987.77, 783.99, 659.25, 493.88];
  notes.forEach((freq, i) => {
    playTone(ctx, freq, i * 0.08, 0.65, 0.034, 'sine');
  });
}

