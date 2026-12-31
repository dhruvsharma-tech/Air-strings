import { describe, expect, it } from 'vitest';
import { isFist } from './fist.js';

function landmarks(folded) {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) {
    points[pip] = { x: 0, y: folded ? 20 : 10 };
    points[tip] = { x: 0, y: folded ? 10 : 20 };
  }
  return points;
}

describe('fist detection', () => {
  it('detects four curled fingers before pinch logic', () => {
    expect(isFist(landmarks(true))).toBe(true);
  });

  it('rejects an open hand', () => {
    expect(isFist(landmarks(false))).toBe(false);
  });
});
