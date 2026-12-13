// Synthesized sound: no audio files, just oscillators shaped into
// sword rings, bow twangs, ember crackles and little victory chimes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05, 880); },
  move() { noiseBurst(0.12, 0.03, 500); },
  sword() { noiseBurst(0.14, 0.09, 2600); tone(1180, 0.16, 'square', 0.025, 420); },
  bow() { tone(340, 0.14, 'sawtooth', 0.035, 90); noiseBurst(0.08, 0.04, 1800, 0.02); },
  magic() { tone(520, 0.3, 'sine', 0.07, 1240); noiseBurst(0.25, 0.05, 900); },
  hit() { noiseBurst(0.16, 0.11, 700); tone(150, 0.18, 'triangle', 0.09, 70); },
  miss() { noiseBurst(0.18, 0.05, 3200); },
  heal() { tone(523, 0.22, 'sine', 0.06); tone(659, 0.26, 'sine', 0.06, null, 0.1); tone(784, 0.34, 'sine', 0.06, null, 0.2); },
  guard() { tone(196, 0.25, 'triangle', 0.08, 147); },
  fall() { tone(392, 0.5, 'triangle', 0.08, 98); noiseBurst(0.4, 0.06, 300); },
  levelup() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, null, i * 0.11)); },
  turnPlayer() { tone(440, 0.16, 'triangle', 0.06); tone(587, 0.22, 'triangle', 0.06, null, 0.12); },
  turnEnemy() { tone(220, 0.24, 'sawtooth', 0.045, 185); tone(165, 0.3, 'sawtooth', 0.045, 147, 0.14); },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.08, null, i * 0.16)); },
  defeat() { [330, 294, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, null, i * 0.22)); },
  denied() { tone(180, 0.12, 'square', 0.04, 140); },
};
