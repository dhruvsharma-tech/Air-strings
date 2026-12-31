import { describe, expect, it } from 'vitest';
import { pointInsideTrash, trashBounds } from './trash.js';

describe('trash zone', () => {
  it('is centered along the bottom of the stage', () => {
    const bounds = trashBounds(1000, 600);
    expect(bounds.x + bounds.width / 2).toBe(500);
    expect(bounds.y + bounds.height).toBe(600);
    expect(pointInsideTrash({ x: 500, y: 590 }, 1000, 600)).toBe(true);
    expect(pointInsideTrash({ x: 50, y: 590 }, 1000, 600)).toBe(false);
  });
});
