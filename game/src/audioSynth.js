// Procedural Web Audio soundscape: dynamic crowd murmur + goal eruption,
// leather ball thump, 34Hz pea-whistle, goalpost clang, net swish, and turf slide.

export function createAudioSynth() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdFilterHi = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      buildNoiseBuffer();
      startCrowdBed();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function buildNoiseBuffer() {
    const len = ctx.sampleRate * 3;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.6;
    }
  }

  function startCrowdBed() {
    if (!ctx || !noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const filterLow = ctx.createBiquadFilter();
    filterLow.type = 'bandpass';
    filterLow.frequency.value = 340;
    filterLow.Q.value = 1.1;

    crowdFilterHi = ctx.createBiquadFilter();
    crowdFilterHi.type = 'bandpass';
    crowdFilterHi.frequency.value = 980;
    crowdFilterHi.Q.value = 1.8;

    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.055;

    src.connect(filterLow);
    src.connect(crowdFilterHi);
    filterLow.connect(crowdGain);
    crowdFilterHi.connect(crowdGain);
    crowdGain.connect(ctx.destination);
    src.start();
  }

  function updateCrowdAmbience(excitement) {
    if (!ctx || !crowdGain || !crowdFilterHi || muted) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, excitement));
    crowdGain.gain.setTargetAtTime(0.05 + clamped * 0.14, now, 0.18);
    crowdFilterHi.frequency.setTargetAtTime(920 + clamped * 1250, now, 0.2);
  }

  function playBallThump(intensity = 0.65) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + intensity * 45, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.08);

    gain.gain.setValueAtTime(0.22 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playCrowdGoalRoar() {
    const ac = ensureContext();
    if (!ac || !noiseBuffer) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(840, now + 2.5);
    filter.Q.value = 1.2;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.16);
    gain.gain.setValueAtTime(0.28, now + 1.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + 2.65);
  }

  function playRefereeWhistle(blasts = 1) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    for (let i = 0; i < blasts; i++) {
      const start = now + i * 0.24;
      const dur = i === blasts - 1 && blasts > 1 ? 0.44 : 0.17;
      const oscA = ac.createOscillator();
      const oscB = ac.createOscillator();
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      const gain = ac.createGain();

      oscA.frequency.value = 2840;
      oscB.frequency.value = 2915;
      lfo.frequency.value = 34;
      lfoGain.gain.value = 0.06;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.setValueAtTime(0.1, start + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(ac.destination);

      oscA.start(start);
      oscB.start(start);
      lfo.start(start);
      oscA.stop(start + dur + 0.02);
      oscB.stop(start + dur + 0.02);
      lfo.stop(start + dur + 0.02);
    }
  }

  function playGoalpostClang() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    [390, 1040, 1680].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  function playNetSwish() {
    const ac = ensureContext();
    if (!ac || !noiseBuffer) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.frequency.exponentialRampToValueAtTime(820, now + 0.24);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + 0.26);
  }

  function playTurfSlide() {
    const ac = ensureContext();
    if (!ac || !noiseBuffer) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    filter.Q.value = 1.4;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + 0.24);
  }

  function toggleMute() {
    muted = !muted;
    if (crowdGain && ctx) {
      crowdGain.gain.setTargetAtTime(muted ? 0 : 0.055, ctx.currentTime, 0.05);
    }
    return muted;
  }

  return {
    unlockAudio: ensureContext,
    updateCrowdAmbience,
    playBallThump,
    playCrowdGoalRoar,
    playRefereeWhistle,
    playGoalpostClang,
    playNetSwish,
    playTurfSlide,
    toggleMute,
    isMuted: () => muted,
  };
}
