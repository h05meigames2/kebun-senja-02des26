// audio.js — semua suara disintesis WebAudio, tanpa file eksternal.
// Nada pendek: tanam, siram, panen, koin, beli, ganti hari, gagal.

let audioContext = null;

export function ensureAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(frequency, durationSeconds, type, volume, whenSeconds = 0) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, ctx.currentTime + whenSeconds);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + whenSeconds + durationSeconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + whenSeconds);
  oscillator.stop(ctx.currentTime + whenSeconds + durationSeconds);
}

export function soundPlant(muted) {
  if (muted) return;
  playTone(320, 0.12, 'sine', 0.18);
  playTone(480, 0.1, 'sine', 0.12, 0.07);
}

export function soundWater(muted) {
  if (muted) return;
  playTone(900, 0.08, 'sine', 0.1);
  playTone(700, 0.08, 'sine', 0.1, 0.08);
  playTone(520, 0.12, 'sine', 0.1, 0.16);
}

export function soundHarvest(muted) {
  if (muted) return;
  playTone(523, 0.1, 'triangle', 0.2);
  playTone(659, 0.1, 'triangle', 0.2, 0.08);
  playTone(784, 0.16, 'triangle', 0.2, 0.16);
}

export function soundCoin(muted) {
  if (muted) return;
  playTone(988, 0.09, 'sine', 0.16);
  playTone(1319, 0.14, 'sine', 0.14, 0.07);
}

export function soundBuy(muted) {
  if (muted) return;
  playTone(440, 0.09, 'square', 0.08);
  playTone(587, 0.12, 'square', 0.08, 0.08);
}

export function soundDayEnd(muted) {
  if (muted) return;
  playTone(392, 0.14, 'sine', 0.14);
  playTone(330, 0.2, 'sine', 0.12, 0.12);
}

export function soundError(muted) {
  if (muted) return;
  playTone(160, 0.16, 'sawtooth', 0.08);
}
