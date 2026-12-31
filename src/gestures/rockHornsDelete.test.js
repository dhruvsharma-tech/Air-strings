import { describe, expect, it } from 'vitest';
import { isRockHorns, updateRockHornsDelete } from './rockHornsDelete.js';
import { stringFromPixels } from '../strings/store.js';

const target = stringFromPixels({
  id: 's1', a: { x: 100, y: 100 }, b: { x: 500, y: 100 },
  stageWidth: 1000, stageHeight: 500, createdAt: 0,
});

function rockHornsAt(x, y = 100) {
  const landmarks = Array.from({ length: 21 }, () => ({ x, y }));
  landmarks[0] = { x, y };
  landmarks[5] = { x, y: y + 40 };
  landmarks[6] = { x, y: y + 70 };
  landmarks[8] = { x, y: y + 110 };
  landmarks[9] = { x, y: y + 40 };
  landmarks[10] = { x, y: y + 70 };
  landmarks[12] = { x, y: y + 55 };
  landmarks[13] = { x, y: y + 40 };
  landmarks[14] = { x, y: y + 70 };
  landmarks[16] = { x, y: y + 55 };
  landmarks[17] = { x, y: y + 35 };
  landmarks[18] = { x, y: y + 60 };
  landmarks[20] = { x, y: y + 100 };
  return { id: 'hand-1', rockHorns: true, landmarks };
}

describe('rock horns deletion gesture', () => {
  it('recognizes index and pinky extended with the middle and ring fingers curled', () => {
    const horns = rockHornsAt(300).landmarks;
    expect(isRockHorns(horns)).toBe(true);

    const openHand = horns.map(point => ({ ...point }));
    openHand[12] = { x: 300, y: 210 };
    openHand[16] = { x: 300, y: 210 };
    expect(isRockHorns(openHand)).toBe(false);
  });

  it('deletes only after a continuous 900 ms hold and locks until the pose ends', () => {
    let result = updateRockHornsDelete({}, [rockHornsAt(300)], [target], 0, 1000, 500);
    expect(result.events).toHaveLength(0);
    result = updateRockHornsDelete(result.state, [rockHornsAt(300)], [target], 899, 1000, 500);
    expect(result.events).toHaveLength(0);
    result = updateRockHornsDelete(result.state, [rockHornsAt(300)], [target], 900, 1000, 500);
    expect(result.events).toEqual([{ type: 'delete', handId: 'hand-1', stringId: 's1' }]);
    result = updateRockHornsDelete(result.state, [rockHornsAt(300)], [target], 1500, 1000, 500);
    expect(result.events).toHaveLength(0);
    expect(result.state['hand-1'].locked).toBe(true);
    expect(updateRockHornsDelete(result.state, [], [target], 1600, 1000, 500).state).toEqual({});
  });

  it('does nothing away from strings and resets after moving away', () => {
    let result = updateRockHornsDelete({}, [rockHornsAt(900, 400)], [target], 0, 1000, 500);
    expect(result.progress).toHaveLength(0);
    result = updateRockHornsDelete({}, [rockHornsAt(300)], [target], 0, 1000, 500);
    expect(result.state['hand-1'].startedAt).toBe(0);
    result = updateRockHornsDelete(result.state, [rockHornsAt(900, 400)], [target], 200, 1000, 500);
    expect(result.state['hand-1']).toBeUndefined();
  });

  it('does not start deletion for a fist pose', () => {
    const fist = { ...rockHornsAt(300), rockHorns: false };
    const result = updateRockHornsDelete({}, [fist], [target], 0, 1000, 500);
    expect(result.progress).toHaveLength(0);
    expect(result.events).toHaveLength(0);
  });
});
