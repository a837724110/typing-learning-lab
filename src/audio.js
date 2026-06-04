const noteFrequencies = [
  196,
  220,
  246.94,
  261.63,
  293.66,
  329.63,
  349.23,
  392,
  440,
  493.88,
  523.25,
  587.33,
  659.25,
  698.46,
  783.99,
  880,
  987.77,
  1046.5,
  1174.66,
  1318.51,
  1396.91,
  1567.98,
  1760,
  1975.53,
  2093,
  2349.32,
  2637.02,
  2793.83,
  3135.96,
  3520,
  3951.07,
  4186.01,
  4698.63,
  5274.04,
  5587.65,
  6271.93
];
let audioContext = null;

/**
 * 获取音频上下文。
 * @returns {AudioContext|null} 音频上下文。
 */
export function getAudioContext() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioContext) audioContext = new AudioCtor();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

/**
 * 播放接近钢琴的短音。
 * @param {number} noteIndex 音阶索引。
 * @param {number} gainValue 音量。
 * @returns {void}
 */
export function playPianoNote(noteIndex, gainValue = 0.28) {
  const context = getAudioContext();
  if (!context) return;

  const now = context.currentTime;
  const frequency = noteFrequencies[Math.abs(noteIndex) % noteFrequencies.length];
  const mainOsc = context.createOscillator();
  const overtoneOsc = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();

  mainOsc.type = "triangle";
  overtoneOsc.type = "sine";
  mainOsc.frequency.setValueAtTime(frequency, now);
  overtoneOsc.frequency.setValueAtTime(frequency * 2.01, now);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2600, now);
  filter.frequency.exponentialRampToValueAtTime(900, now + 0.38);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.04, now + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

  mainOsc.connect(filter);
  overtoneOsc.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  mainOsc.start(now);
  overtoneOsc.start(now);
  mainOsc.stop(now + 0.76);
  overtoneOsc.stop(now + 0.76);
}

/**
 * 播放答题反馈音。
 * @param {boolean} success 是否答对。
 * @returns {void}
 */
export function playFeedback(success) {
  if (success) {
    playPianoNote(2, 0.22);
    window.setTimeout(() => playPianoNote(4, 0.2), 90);
    window.setTimeout(() => playPianoNote(7, 0.18), 180);
    return;
  }
  playPianoNote(1, 0.16);
}
