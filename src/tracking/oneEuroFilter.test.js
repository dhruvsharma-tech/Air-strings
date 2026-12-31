import { describe, expect, it } from 'vitest';
import { createLandmarkSmoother, createOneEuroFilter } from './oneEuroFilter.js';

describe('One Euro filter', () => {
  it('starts at the first value and smooths a sudden movement', () => {
    const filter = createOneEuroFilter({ minCutoff: 1, beta: 0.01, derivativeCutoff: 1 });
    expect(filter.filter(0, 0)).toBe(0);
    const filtered = filter.filter(100, 1 / 30);

    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(100);
  });

  it('resets its timing and value history', () => {
    const filter = createOneEuroFilter();
    filter.filter(10, 1);
    filter.reset();
    expect(filter.filter(50, 1)).toBe(50);
  });

  it('keeps one independent filter set per hand and can reset a lost hand', () => {
    const smoother = createLandmarkSmoother();
    const first = [{ x: 10, y: 20, z: 0 }];
    const moved = [{ x: 100, y: 20, z: 0 }];
    smoother.update('hand-1', first, 0);
    smoother.update('hand-2', [{ x: 300, y: 20, z: 0 }], 0);

    const handOne = smoother.update('hand-1', moved, 1 / 30);
    expect(handOne[0].x).toBeLessThan(100);
    smoother.resetHand('hand-1');
    expect(smoother.update('hand-1', moved, 2 / 30)[0].x).toBe(100);
  });
});
