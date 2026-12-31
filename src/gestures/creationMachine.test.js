import { describe, expect, it } from 'vitest';
import { createCreationState, reduceCreation } from './creationMachine.js';

const options = { stageWidth: 1000, minimumLengthRatio: 0.08, missingHandGraceMs: 300 };
const pinch = (x, { started = false, ended = false, active = true, lastX = x } = {}) => ({
  active,
  started,
  ended,
  position: { x, y: 100 },
  lastValidPosition: { x: lastX, y: 100 },
});

describe('creation state machine', () => {
  it('waits for a second pinch and places after both hands release', () => {
    let state = createCreationState();
    state = reduceCreation(state, [{ id: 'a', pinch: pinch(100, { started: true }) }], 0, options).state;
    expect(state.phase).toBe('ONE_PINCH');

    state = reduceCreation(state, [
      { id: 'a', pinch: pinch(120) },
      { id: 'b', pinch: pinch(700, { started: true }) },
    ], 20, options).state;
    expect(state.phase).toBe('DRAWING');

    state = reduceCreation(state, [
      { id: 'a', pinch: pinch(150, { active: false, ended: true, lastX: 130 }) },
      { id: 'b', pinch: pinch(700) },
    ], 40, options).state;
    expect(state.phase).toBe('ONE_RELEASED');

    const result = reduceCreation(state, [
      { id: 'b', pinch: pinch(710, { active: false, ended: true, lastX: 705 }) },
    ], 60, options);
    expect(result.state.phase).toBe('IDLE');
    expect(result.events[0].type).toBe('place');
    expect(result.events[0].a.x).toBe(130);
    expect(result.events[0].b.x).toBe(705);
  });

  it('cancels when the first pinch releases before another begins', () => {
    const state = { phase: 'ONE_PINCH', id: 'a', point: { x: 100, y: 1 }, lastSeenAt: 0 };
    const result = reduceCreation(state, [
      { id: 'a', pinch: pinch(100, { active: false, ended: true }) },
    ], 20, options);
    expect(result.state.phase).toBe('IDLE');
    expect(result.events[0].reason).toBe('released-alone');
  });

  it('discards strings shorter than eight percent of stage width', () => {
    const state = {
      phase: 'ONE_RELEASED',
      hands: [
        { id: 'a', point: { x: 100, y: 100 }, released: true, lostAt: null },
        { id: 'b', point: { x: 150, y: 100 }, released: true, lostAt: null },
      ],
    };
    const result = reduceCreation(state, [], 100, options);
    expect(result.events[0]).toEqual({ type: 'discarded', reason: 'too-short' });
  });
});
