import { describe, it, expect } from 'vitest';
import { videoToStage } from './coordinates.js';

describe('videoToStage', () => {
  it('converts center point correctly on matching aspect ratios', () => {
    const result = videoToStage(0.5, 0.5, 1280, 720, 1280, 720);
    expect(result.x).toBeCloseTo(0.5);
    expect(result.y).toBeCloseTo(0.5);
  });

  it('mirrors X coordinate', () => {
    const result = videoToStage(0, 0.5, 1280, 720, 1280, 720);
    expect(result.x).toBeCloseTo(1); // 0 becomes 1
    expect(result.y).toBeCloseTo(0.5);
  });

  it('handles wide window (crops left/right)', () => {
    // Wide stage: 1920x720 (aspect 2.67)
    // Video: 1280x720 (aspect 1.78)
    // Scale by height, crop sides
    const result = videoToStage(0.5, 0.5, 1280, 720, 1920, 720);
    expect(result.x).toBeCloseTo(0.5);
    expect(result.y).toBeCloseTo(0.5);
  });

  it('handles tall window (crops top/bottom)', () => {
    // Tall stage: 720x1280 (aspect 0.56)
    // Video: 1280x720 (aspect 1.78)
    // Scale by width, crop top/bottom
    const result = videoToStage(0.5, 0.5, 1280, 720, 720, 1280);
    expect(result.x).toBeCloseTo(0.5);
    expect(result.y).toBeCloseTo(0.5);
  });

  it('maps corners correctly in wide window', () => {
    // Wide window crops top/bottom, so Y values may extend outside [0,1]
    const topLeft = videoToStage(0, 0, 1280, 720, 1920, 720);
    expect(topLeft.x).toBeCloseTo(1); // Mirrored
    expect(topLeft.y).toBeLessThan(0.1); // Cropped, may be negative

    const bottomRight = videoToStage(1, 1, 1280, 720, 1920, 720);
    expect(bottomRight.x).toBeCloseTo(0); // Mirrored
    expect(bottomRight.y).toBeGreaterThan(0.9); // Cropped, may exceed 1
  });

  it('maps corners correctly in tall window', () => {
    // Tall window crops left/right, so X values may extend outside [0,1]
    const topLeft = videoToStage(0, 0, 1280, 720, 720, 1280);
    expect(topLeft.x).toBeGreaterThan(0.9); // Mirrored and cropped
    expect(topLeft.y).toBeCloseTo(0);

    const bottomRight = videoToStage(1, 1, 1280, 720, 720, 1280);
    expect(bottomRight.x).toBeLessThan(0.1); // Mirrored and cropped
    expect(bottomRight.y).toBeCloseTo(1);
  });
});
