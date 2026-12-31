import { describe, expect, it } from 'vitest';
import { createPinchState, updatePinch } from './pinch.js';

const thresholds = { pinchStartRatio: 0.25, pinchEndRatio: 0.4, pinchStableFrames: 3 };

function sample(ratio, fist = false) {
  const landmarks = Array.from({ length: 9 }, () => ({ x: 0, y: 0 }));
  landmarks[4] = { x: 0, y: 0 };
  landmarks[8] = { x: ratio * 100, y: 0 };
  return {
    landmarks,
    size: 100,
    fist,
    position: { x: ratio, y: 1 },
  };
}

describe('pinch hysteresis', () => {
  it('starts and ends only after three stable frames', () => {
    let state = createPinchState();
    let result = updatePinch(state, sample(0.2), thresholds);
    state = result.state;
    expect(result.started).toBe(false);
    state = updatePinch(state, sample(0.2), thresholds).state;
    result = updatePinch(state, sample(0.2), thresholds);
    state = result.state;
    expect(result.started).toBe(true);

    state = updatePinch(state, sample(0.45), thresholds).state;
    state = updatePinch(state, sample(0.45), thresholds).state;
    result = updatePinch(state, sample(0.45), thresholds);
    expect(result.ended).toBe(true);
  });

  it('never reports a fist as a pinch', () => {
    let state = createPinchState();
    state = updatePinch(state, sample(0.1), thresholds).state;
    state = updatePinch(state, sample(0.1), thresholds).state;
    const result = updatePinch(state, sample(0.1, true), thresholds);
    expect(result.active).toBe(false);
    expect(result.started).toBe(false);
  });
});
