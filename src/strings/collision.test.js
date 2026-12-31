import { describe, expect, it } from 'vitest';
import { cooldownAllows, cooldownKey, findStringCrossings, movementSpeed, segmentIntersection } from './collision.js';
import { stringFromPixels } from './store.js';

describe('string collision geometry', () => {
  it('detects a fast crossing and includes endpoint contact', () => {
    const crossing = segmentIntersection(
      { x: 50, y: 0 }, { x: 50, y: 100 },
      { x: 0, y: 50 }, { x: 100, y: 50 },
    );
    expect(crossing).toMatchObject({ x: 50, y: 50 });

    const endpoint = segmentIntersection(
      { x: -20, y: 0 }, { x: 0, y: 0 },
      { x: 0, y: 0 }, { x: 0, y: 100 },
    );
    expect(endpoint).toMatchObject({ x: 0, y: 0 });
  });

  it('rejects parallel, collinear and zero-length movement', () => {
    expect(segmentIntersection({ x: 0, y: 1 }, { x: 10, y: 1 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeNull();
    expect(segmentIntersection({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }, { x: 15, y: 0 })).toBeNull();
    expect(segmentIntersection({ x: 2, y: 2 }, { x: 2, y: 2 }, { x: 0, y: 0 }, { x: 5, y: 5 })).toBeNull();
  });

  it('uses speed and a per-hand, finger, string cooldown', () => {
    expect(movementSpeed({ x: 0, y: 0 }, { x: 30, y: 40 }, 100)).toBe(500);
    const cooldowns = new Map();
    const key = cooldownKey('hand-1', 8, 's1');
    expect(cooldownAllows(cooldowns, key, 100, 150)).toBe(true);
    expect(cooldownAllows(cooldowns, key, 249, 150)).toBe(false);
    expect(cooldownAllows(cooldowns, key, 250, 150)).toBe(true);
  });

  it('accepts a near pass within the fingertip radius but rejects a parallel swipe', () => {
    const string = stringFromPixels({
      id: 's1', a: { x: 0, y: 50 }, b: { x: 100, y: 50 },
      stageWidth: 100, stageHeight: 100, createdAt: 0,
    });
    const options = { minimumSpeed: 150, cooldownMs: 150, hitRadiusPx: 10, minimumNormalMotionPx: 4 };
    const nearPass = findStringCrossings(
      { point: { x: 50, y: 0 }, timeMs: 0 },
      { point: { x: 50, y: 40 }, timeMs: 16 },
      'hand-1', 1, [string], 100, 100, 16, options, new Map(),
    );
    expect(nearPass).toHaveLength(1);

    const parallelSwipe = findStringCrossings(
      { point: { x: 0, y: 55 }, timeMs: 0 },
      { point: { x: 100, y: 55 }, timeMs: 16 },
      'hand-1', 1, [string], 100, 100, 16, options, new Map(),
    );
    expect(parallelSwipe).toHaveLength(0);
  });
});
