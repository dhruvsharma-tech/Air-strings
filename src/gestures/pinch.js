import { pointDistance } from './fist.js';

export function createPinchState() {
  return {
    active: false,
    startFrames: 0,
    releaseFrames: 0,
    lastValidPosition: null,
  };
}

export function updatePinch(state, { landmarks, size, fist, position }, config) {
  const previous = state || createPinchState();
  const ratio = size > 0 ? pointDistance(landmarks[4], landmarks[8]) / size : Infinity;
  const next = { ...previous };
  let started = false;
  let ended = false;

  if (fist) {
    ended = next.active;
    next.active = false;
    next.startFrames = 0;
    next.releaseFrames = 0;
    next.lastValidPosition = null;
  } else if (!next.active) {
    next.releaseFrames = 0;
    if (ratio < config.pinchStartRatio) {
      next.startFrames += 1;
      if (next.startFrames >= config.pinchStableFrames) {
        next.active = true;
        started = true;
        next.lastValidPosition = position;
      }
    } else {
      next.startFrames = 0;
    }
  } else if (ratio > config.pinchEndRatio) {
    next.releaseFrames += 1;
    if (next.releaseFrames >= config.pinchStableFrames) {
      next.active = false;
      next.releaseFrames = 0;
      next.startFrames = 0;
      ended = true;
    }
  } else {
    next.releaseFrames = 0;
    if (ratio < config.pinchStartRatio) next.lastValidPosition = position;
  }

  return {
    state: next,
    active: next.active,
    started,
    ended,
    ratio,
    position,
    lastValidPosition: ended ? previous.lastValidPosition : next.lastValidPosition,
  };
}
