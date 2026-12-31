import { describe, expect, it, vi } from 'vitest';
import { drawString } from './render.js';
import { stringFromPixels } from './store.js';

function context() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
  };
}

describe('string rendering', () => {
  it('draws a resting string with a note label', () => {
    const canvasContext = context();
    const string = stringFromPixels({
      id: 's1', a: { x: 10, y: 20 }, b: { x: 500, y: 200 },
      stageWidth: 1000, stageHeight: 500, createdAt: 0,
    });

    expect(() => drawString(canvasContext, string, 1000, 500, 1000)).not.toThrow();
    expect(canvasContext.fillText).toHaveBeenCalledWith(
      expect.stringContaining(string.note),
      expect.any(Number),
      expect.any(Number),
    );
  });

  it('draws a vibrating shape from the stored resting endpoints', () => {
    const canvasContext = context();
    const string = stringFromPixels({
      id: 's1', a: { x: 10, y: 20 }, b: { x: 500, y: 200 },
      stageWidth: 1000, stageHeight: 500, createdAt: 0,
    });
    const vibration = { startedAt: 900, amplitude: 12 };

    expect(() => drawString(canvasContext, string, 1000, 500, 1000, vibration)).not.toThrow();
    expect(canvasContext.lineTo.mock.calls.length).toBeGreaterThan(30);
  });
});
