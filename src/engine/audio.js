// Tiny WebAudio synth for chiptune-ish SFX. No audio files needed.
let ctx = null, master = null, enabled = true, thrustNode = null, thrustGain = null, noiseBuf = null;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ctx = null; }
}
export function resumeAudio() { if (ctx && ctx.state === 'suspended' && ctx.resume) ctx.resume(); }
export function setSound(on) { enabled = on; if (!on) thrust(false); }

function tone(freq, dur, type, vol, slide, delay) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, freq, vol, delay) {
  if (!ctx || !enabled || !noiseBuf) return;
  const t0 = ctx.currentTime + (delay || 0);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t0); s.stop(t0 + dur + 0.02);
}

export const sfx = {
  dig: function (hard) { noise(0.06, 300 + hard * 160, 0.16); },
  break: function (hard) { noise(0.14, 200 + hard * 90, 0.25); tone(90 + hard * 10, 0.08, 'triangle', 0.12, 0.6); },
  pickup: function () { tone(660, 0.06, 'square', 0.12); tone(990, 0.08, 'square', 0.1, 1, 0.05); },
  rare: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, 0.12, 'square', 0.1, 1, i * 0.07); }); },
  bonk: function () { tone(110, 0.12, 'square', 0.15, 0.5); },
  coin: function () { tone(988, 0.07, 'square', 0.12); tone(1319, 0.14, 'square', 0.12, 1, 0.07); },
  build: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.1, 'triangle', 0.18, 1, i * 0.06); }); },
  upgrade: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.11, 'square', 0.12, 1, i * 0.07); }); },
  hurt: function () { tone(220, 0.18, 'sawtooth', 0.16, 0.4); noise(0.12, 500, 0.12); },
  land: function () { noise(0.07, 180, 0.14); },
  click: function () { tone(1200, 0.03, 'square', 0.06); },
  error: function () { tone(180, 0.1, 'square', 0.12); tone(140, 0.12, 'square', 0.12, 1, 0.08); },
  discover: function () { [659, 784, 988, 1319, 1568].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.16, 1, i * 0.08); }); },
  boom: function () { noise(0.5, 120, 0.45); tone(60, 0.4, 'sawtooth', 0.2, 0.4); },
  launch: function () { noise(1.6, 150, 0.35); tone(80, 1.5, 'sawtooth', 0.15, 3); },
  scan: function () { tone(400, 0.5, 'sine', 0.15, 4); },
  geiger: function () { noise(0.012, 2400 + Math.random() * 1200, 0.09); },
  teleport: function () { tone(300, 0.4, 'sine', 0.18, 6); tone(600, 0.4, 'sine', 0.1, 4, 0.1); }
};

export function thrust(on) {
  if (!ctx || !noiseBuf) return;
  if (on && enabled) {
    if (!thrustNode) {
      thrustNode = ctx.createBufferSource(); thrustNode.buffer = noiseBuf; thrustNode.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      thrustGain = ctx.createGain(); thrustGain.gain.value = 0;
      thrustNode.connect(f); f.connect(thrustGain); thrustGain.connect(master);
      thrustNode.start();
    }
    thrustGain.gain.setTargetAtTime(0.12, ctx.currentTime, 0.05);
  } else if (thrustGain) {
    thrustGain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  }
}
