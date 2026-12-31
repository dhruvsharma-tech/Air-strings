import { describe, expect, it } from 'vitest';
import { updateFistDelete } from './fistDelete.js';
import { stringFromPixels } from '../strings/store.js';

const target = stringFromPixels({
  id: 's1', a: { x: 100, y: 100 }, b: { x: 500, y: 100 },
  stageWidth: 1000, stageHeight: 500, createdAt: 0,
});

function fistAt(x, y = 100) {
  const landmarks = Array.from({ length: 21 }, () => ({ x, y }));
  return { id: 'hand-1', fist: true, landmarks };
}

describe('fist deletion timer', () => {
  it('deletes after a continuous 700 ms hold over a string and locks until opening', () => {
    let result = updateFistDelete({}, [fistAt(300)], [target], 0, 1000, 500);
    expect(result.events).toHaveLength(0);
    result = updateFistDelete(result.state, [fistAt(300)], [target], 699, 1000, 500);
    expect(result.events).toHaveLength(0);
    result = updateFistDelete(result.state, [fistAt(300)], [target], 700, 1000, 500);
    expect(result.events).toEqual([{ type: 'delete', handId: 'hand-1', stringId: 's1' }]);
    result = updateFistDelete(result.state, [fistAt(300)], [target], 1500, 1000, 500);
    expect(result.events).toHaveLength(0);
    expect(result.state['hand-1'].locked).toBe(true);
  });

  it('does nothing in empty space and resets when a hand moves away or disappears', () => {
    let result = updateFistDelete({}, [fistAt(900, 400)], [target], 0, 1000, 500);
    expect(result.progress).toHaveLength(0);
    result = updateFistDelete({}, [fistAt(300)], [target], 0, 1000, 500);
    expect(result.state['hand-1'].startedAt).toBe(0);
    result = updateFistDelete(result.state, [fistAt(900, 400)], [target], 200, 1000, 500);
    expect(result.state['hand-1']).toBeUndefined();
    expect(updateFistDelete(result.state, [], [target], 500, 1000, 500).state).toEqual({});
  });
});
