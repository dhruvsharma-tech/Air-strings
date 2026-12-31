import { describe, expect, it } from 'vitest';
import { addString, pixelPoint, stringFromPixels, stringPixels } from './store.js';

describe('string storage and pitch', () => {
  it('stores normalized endpoints and converts them back to stage pixels', () => {
    const string = stringFromPixels({
      id: 's1',
      a: { x: 100, y: 50 },
      b: { x: 800, y: 100 },
      stageWidth: 1000,
      stageHeight: 500,
      createdAt: 10,
    });
    expect(string.a).toEqual({ x: 0.1, y: 0.1 });
    expect(stringPixels(string, 2000, 1000).b).toEqual({ x: 1600, y: 200 });
    expect(pixelPoint(string.a, 1000, 500)).toEqual({ x: 100, y: 50 });
  });

  it('maps ten length bands from short A4 to long C3', () => {
    const notes = [
      [0.08, 'A4'], [0.15, 'G4'], [0.22, 'E4'], [0.29, 'D4'], [0.36, 'C4'],
      [0.43, 'A3'], [0.50, 'G3'], [0.57, 'E3'], [0.64, 'D3'], [0.71, 'C3'],
    ];
    for (const [ratio, expected] of notes) {
      const string = stringFromPixels({
        id: 's', a: { x: 0, y: 0 }, b: { x: ratio * 1000, y: 0 },
        stageWidth: 1000, stageHeight: 600, createdAt: 0,
      });
      expect(string.note).toBe(expected);
    }
  });

  it('does not exceed the maximum string count', () => {
    const strings = [{ id: 'one' }];
    expect(addString(strings, { id: 'two' }, 1)).toBe(strings);
  });
});
