// Marigold Hollow — tiny original sounds, all synthesized with WebAudio.
// No audio files, no network: a few soft blips for digging, watering, planting
// and the little coin chime when a harvest sells.

let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function unlockAudio() {
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

function blip(freq, seconds, type, volume, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  const start = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playSound(name, muted) {
  if (muted) return;
  try {
    if (name === 'dig') blip(140, 0.12, 'triangle', 0.12);
    else if (name === 'plant') {
      blip(520, 0.1, 'sine', 0.1);
      blip(780, 0.12, 'sine', 0.08, 0.07);
    } else if (name === 'water') {
      blip(900, 0.08, 'sine', 0.05);
      blip(700, 0.1, 'sine', 0.05, 0.08);
      blip(500, 0.12, 'sine', 0.05, 0.16);
    } else if (name === 'harvest') {
      blip(660, 0.09, 'triangle', 0.1);
      blip(880, 0.14, 'triangle', 0.1, 0.08);
    } else if (name === 'coin') {
      blip(990, 0.09, 'sine', 0.1);
      blip(1320, 0.18, 'sine', 0.1, 0.09);
    } else if (name === 'sleep') {
      blip(392, 0.2, 'sine', 0.07);
      blip(330, 0.25, 'sine', 0.07, 0.15);
    } else if (name === 'error') blip(180, 0.15, 'square', 0.05);
  } catch {
    // Sound is garnish: a missing AudioContext must never break the game.
  }
}
