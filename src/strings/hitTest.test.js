import { describe, expect, it } from 'vitest';
import { hitTestStrings, pointToSegmentDistance } from './hitTest.js';
import { stringFromPixels } from './store.js';

const first = stringFromPixels({
  id: 'first', a: { x: 100, y: 100 }, b: { x: 500, y: 100 },
  stageWidth: 1000, stageHeight: 500, createdAt: 0,
});
const second = stringFromPixels({
  id: 'second', a: { x: 200, y: 220 }, b: { x: 600, y: 220 },
  stageWidth: 1000, stageHeight: 500, createdAt: 0,
});

describe('string hit testing', () => {
  it('gives endpoints priority over the middle of a string', () => {
    const hit = hitTestStrings([first], { x: 102, y: 100 }, 1000, 500, 40);
    expect(hit).toMatchObject({ kind: 'endpoint', endpoint: 'a', string: { id: 'first' } });
  });

  it('chooses the nearest eligible string and skips reserved strings', () => {
    const hit = hitTestStrings([first, second], { x: 350, y: 210 }, 1000, 500, 30);
    expect(hit.string.id).toBe('second');
    const reserved = hitTestStrings([first, second], { x: 350, y: 210 }, 1000, 500, 30, new Set(['second']));
    expect(reserved).toBeNull();
  });

  it('measures point-to-segment distance in pixels', () => {
    expect(pointToSegmentDistance({ x: 40, y: 15 }, { x: 0, y: 0 }, { x: 100, y: 0 })).toBe(15);
  });
});
