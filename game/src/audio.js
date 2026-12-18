// Synthesised WebAudio sounds for the Lantern Duel — card flips, trick hits,
// heals and the win/loss chimes. No audio files, nothing loaded over the network.
let ctx = null, muted = false;
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  play: () => { tone(392, 0.12, 'triangle', 0.07); tone(587, 0.16, 'triangle', 0.06, 0.07); },
  flip: () => tone(880, 0.09, 'sine', 0.05, 0, 320),
  hit: () => { tone(160, 0.22, 'sawtooth', 0.07, 0, -70); tone(90, 0.3, 'sine', 0.1); },
  heal: () => { tone(523, 0.18, 'sine', 0.06); tone(784, 0.24, 'sine', 0.06, 0.1); },
  tie: () => tone(440, 0.2, 'sine', 0.05),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.08, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.08, i * 0.15)),
};
