import { describe, expect, it } from 'vitest';
import { cooldownAllows, cooldownKey, movementSpeed, segmentIntersection } from './collision.js';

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
});
