// Synthesized sound effects with WebAudio: no audio files, everything is
// oscillators and filtered noise. The context starts on the first user
// gesture so browsers never block it, and every call is safe when muted.

let audioContext = null;
let masterGain = null;
let muted = false;
let noiseBuffer = null;

export function initAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : 0.5;
    masterGain.connect(audioContext.destination);
    const length = audioContext.sampleRate * 0.5;
    noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (masterGain && audioContext) {
    masterGain.gain.setValueAtTime(muted ? 0 : 0.5, audioContext.currentTime);
  }
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freqStart, freqEnd, seconds, type, volume) {
  if (!audioContext || !masterGain || muted) return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(masterGain);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound must never break the game.
  }
}

function noiseBurst(seconds, volume, filterFreq) {
  if (!audioContext || !masterGain || !noiseBuffer || muted) return;
  try {
    const now = audioContext.currentTime;
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(masterGain);
    source.start(now);
    source.stop(now + seconds + 0.02);
  } catch {
    // Sound must never break the game.
  }
}

export function sfxWhiff() {
  noiseBurst(0.08, 0.12, 1800);
}

export function sfxHit(heavy) {
  tone(heavy ? 150 : 190, 60, heavy ? 0.18 : 0.12, 'square', heavy ? 0.5 : 0.35);
  noiseBurst(heavy ? 0.16 : 0.1, 0.3, 900);
}

export function sfxBlock() {
  tone(620, 420, 0.07, 'triangle', 0.3);
  noiseBurst(0.05, 0.15, 2600);
}

export function sfxBoltLaunch() {
  tone(280, 900, 0.18, 'sawtooth', 0.22);
}

export function sfxBoltHit() {
  tone(500, 90, 0.22, 'sawtooth', 0.4);
  noiseBurst(0.2, 0.35, 1200);
}

export function sfxJump() {
  tone(300, 560, 0.12, 'sine', 0.18);
}

export function sfxBell() {
  tone(880, 880, 0.35, 'sine', 0.35);
  tone(1320, 1320, 0.3, 'sine', 0.2);
}

export function sfxKO() {
  tone(220, 40, 0.6, 'square', 0.55);
  noiseBurst(0.5, 0.45, 700);
}

export function sfxSelect() {
  tone(520, 780, 0.09, 'triangle', 0.25);
}
