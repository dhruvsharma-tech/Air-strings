import { describe, expect, it } from 'vitest';
import { vibrationAmplitude, vibrationOffset } from './vibration.js';

describe('string vibration', () => {
  it('has zero displacement at both endpoints', () => {
    expect(vibrationOffset(0, 0.1, 20)).toBeCloseTo(0);
    expect(vibrationOffset(1, 0.1, 20)).toBeCloseTo(0);
  });

  it('decays over time and caps amplitude', () => {
    const early = Math.abs(vibrationOffset(0.5, 0.03, 20));
    const later = Math.abs(vibrationOffset(0.5, 0.8, 20));
    expect(later).toBeLessThan(early);
    expect(vibrationAmplitude(10000)).toBe(24);
  });
});
