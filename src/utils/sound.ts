let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.3));
  }
  noiseBuffer = buffer;
  return buffer;
}

export function playKeystrokeSound(volume = 0.55, key?: string): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const clampedVol = Math.max(0.05, Math.min(1, volume));
  const now = ctx.currentTime;

  // Slight organic pitch variation so rapid typing feels natural
  const jitter = 0.94 + Math.random() * 0.12;
  const isEnter = key === 'Enter';
  const isSpace = key === ' ';
  const isBackspace = key === 'Backspace' || key === 'Delete';

  const baseFreq = isEnter
    ? 175 * jitter
    : isSpace
    ? 195 * jitter
    : isBackspace
    ? 260 * jitter
    : 230 * jitter;

  // 1. Tactile low-mid key body ("thock")
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.024);

  oscGain.gain.setValueAtTime(0.001, now);
  oscGain.gain.linearRampToValueAtTime(0.18 * clampedVol, now + 0.002);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);

  // 2. Crisp short switch click transient
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(
    isBackspace ? 1600 * jitter : isEnter ? 1400 * jitter : 2200 * jitter,
    now
  );
  filter.Q.setValueAtTime(1.6, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.001, now);
  noiseGain.gain.linearRampToValueAtTime(0.22 * clampedVol, now + 0.0015);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.022);
}

export function primeAiAudioContext(): void {
  getAudioContext();
}

export function playAiCompletionSound(volume = 0.65, isError = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const playNotes = () => {
    const clampedVol = Math.max(0.15, Math.min(1, volume));
    const startBase = ctx.currentTime + 0.015;
    const notes = isError
      ? [
          {freq: 440, delay: 0, dur: 0.18},
          {freq: 329.63, delay: 0.13, dur: 0.28},
        ]
      : [
          {freq: 523.25, delay: 0, dur: 0.22},
          {freq: 659.25, delay: 0.095, dur: 0.24},
          {freq: 783.99, delay: 0.19, dur: 0.36},
        ];

    for (const note of notes) {
      const t0 = startBase + note.delay;
      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const gain = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(note.freq, t0);

      oscHarm.type = 'triangle';
      oscHarm.frequency.setValueAtTime(note.freq * 2, t0);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.18, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.24 * clampedVol, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + note.dur);

      oscMain.connect(gain);
      oscHarm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      oscMain.start(t0);
      oscHarm.start(t0);
      oscMain.stop(t0 + note.dur + 0.02);
      oscHarm.stop(t0 + note.dur + 0.02);
    }
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(playNotes).catch(() => {});
  } else {
    playNotes();
  }
}

export function playScottGrabSound(volume = 0.65): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    const v = Math.max(0.15, Math.min(1, volume));
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * v, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}

export function playScottWiggleSound(volume = 0.65): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    const v = Math.max(0.15, Math.min(1, volume));
    const now = ctx.currentTime + 0.01;
    const pitchBase = 480 + Math.random() * 140;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchBase, now);
    osc.frequency.exponentialRampToValueAtTime(pitchBase * 1.25, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(pitchBase * 0.85, now + 0.095);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * v, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}

export function playScottDropSound(volume = 0.65): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    const v = Math.max(0.15, Math.min(1, volume));
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * v, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}

export function playScottHappySound(volume = 0.65): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    const v = Math.max(0.15, Math.min(1, volume));
    const now = ctx.currentTime + 0.01;
    const freqs = [523.25, 698.46];
    freqs.forEach((freq, idx) => {
      const t0 = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t0 + 0.07);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.16 * v, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    });
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}

export function speakScottPhrase(phrase: string, volume = 0.7): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase);
    const voices = synth.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('pt-br')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }
    utterance.lang = 'pt-BR';
    utterance.pitch = 1.24;
    utterance.rate = 1.1;
    utterance.volume = Math.max(0.2, Math.min(1, volume));
    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis failures on unsupported browsers
  }
}

