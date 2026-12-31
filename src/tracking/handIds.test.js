import { describe, expect, it } from 'vitest';
import { createHandIdState, updateHandIds } from './handIds.js';

function hand(x, y = 0) {
  return [{ x, y }, { x, y: y + 1 }];
}

describe('hand ID matching', () => {
  it('keeps IDs when detector order changes', () => {
    let state = createHandIdState();
    let result = updateHandIds(state, [hand(10), hand(100)], 0);
    state = result.state;
    const leftId = result.hands[0].id;
    const rightId = result.hands[1].id;

    result = updateHandIds(state, [hand(98), hand(12)], 16);
    expect(result.hands[0].id).toBe(rightId);
    expect(result.hands[1].id).toBe(leftId);
  });

  it('uses the lowest total wrist distance for two-hand assignment', () => {
    let state = createHandIdState();
    const initial = updateHandIds(state, [hand(0), hand(10)], 0);
    state = initial.state;

    const result = updateHandIds(state, [hand(6), hand(5)], 16);
    expect(result.hands[0].id).toBe(initial.hands[1].id);
    expect(result.hands[1].id).toBe(initial.hands[0].id);
  });

  it('retains an ID through a short tracking loss and expires it after the grace period', () => {
    let state = createHandIdState();
    const first = updateHandIds(state, [hand(20)], 0);
    state = updateHandIds(first.state, [], 200).state;

    const returned = updateHandIds(state, [hand(21)], 250);
    expect(returned.hands[0].id).toBe(first.hands[0].id);

    const expired = updateHandIds(returned.state, [], 600);
    const newHand = updateHandIds(expired.state, [hand(21)], 620);
    expect(newHand.hands[0].id).not.toBe(first.hands[0].id);
  });
});
