import { config } from '../config.js';

export function vibrationAmplitude(speed, options = config.vibration) {
  const amount = Math.max(0, Math.min(1, speed / options.speedForMaxAmplitude));
  return options.minAmplitude + amount * (options.maxAmplitude - options.minAmplitude);
}

export function vibrationOffset(position, elapsedSeconds, amplitude, options = config.vibration) {
  if (elapsedSeconds < 0 || elapsedSeconds > options.lifetimeSeconds) return 0;
  return amplitude
    * Math.sin(Math.PI * position)
    * Math.sin(2 * Math.PI * options.frequencyHz * elapsedSeconds)
    * Math.exp(-elapsedSeconds / options.decaySeconds);
}

export function recordVibration(vibrations, stringId, timeMs, speed, options = config.vibration) {
  vibrations.set(stringId, { startedAt: timeMs, amplitude: vibrationAmplitude(speed, options) });
}

export function currentVibration(vibrations, stringId, timeMs, options = config.vibration) {
  const vibration = vibrations.get(stringId);
  if (!vibration) return null;
  const elapsedSeconds = (timeMs - vibration.startedAt) / 1000;
  if (elapsedSeconds < 0 || elapsedSeconds > options.lifetimeSeconds) {
    vibrations.delete(stringId);
    return null;
  }
  return { ...vibration, elapsedSeconds };
}
