import * as Tone from 'tone';
import { config } from '../config.js';

let engine = null;
let initialization = null;

export async function startSoundEngine() {
  await Tone.start();
  if (engine) return engine;
  if (initialization) return initialization;

  initialization = (async () => {
    const limiter = new Tone.Limiter(config.audio.limiterDb);
    const reverb = new Tone.Reverb({
      decay: config.audio.reverbDecay,
      preDelay: config.audio.reverbPreDelay,
      wet: config.audio.reverbWet,
    });
    await reverb.generate();
    reverb.connect(limiter);
    limiter.toDestination();

    const voices = Array.from({ length: config.audio.voiceCount }, () => new Tone.PluckSynth({
      attackNoise: config.audio.attackNoise,
      dampening: config.audio.dampening,
      resonance: config.audio.resonance,
      release: config.audio.release,
    }).connect(reverb));

    engine = { voices, nextVoice: 0, reverb, limiter };
    return engine;
  })();

  try {
    return await initialization;
  } finally {
    initialization = null;
  }
}

export function playString(note) {
  if (!engine) return false;
  const voice = engine.voices[engine.nextVoice];
  engine.nextVoice = (engine.nextVoice + 1) % engine.voices.length;
  if (Tone.getContext().state === 'running') {
    voice.triggerAttack(note);
  } else {
    Tone.start().then(() => voice.triggerAttack(note)).catch(() => {});
  }
  return true;
}

export function soundState() {
  return Tone.getContext().state;
}

export function disposeSoundEngine() {
  if (!engine) return;
  for (const voice of engine.voices) voice.dispose();
  engine.reverb.dispose();
  engine.limiter.dispose();
  engine = null;
}
