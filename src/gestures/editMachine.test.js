import { describe, expect, it } from 'vitest';
import { beginPinchSession, restoreEditedString, updateEditedString } from './editMachine.js';
import { stringFromPixels, stringPixels } from '../strings/store.js';

const string = stringFromPixels({
  id: 's1', a: { x: 100, y: 100 }, b: { x: 500, y: 100 },
  stageWidth: 1000, stageHeight: 500, createdAt: 1,
});

describe('string editing', () => {
  it('selects endpoint hits before middle hits and fixes the decision at pinch start', () => {
    const endpoint = beginPinchSession('hand-1', { x: 100, y: 100 }, [string], 1000, 500);
    expect(endpoint).toMatchObject({ mode: 'EDIT', kind: 'endpoint', endpoint: 'a' });
    const create = beginPinchSession('hand-1', { x: 800, y: 400 }, [string], 1000, 500);
    expect(create.mode).toBe('CREATE');
  });

  it('moves a whole string by the pinch delta and keeps its stored note', () => {
    const session = beginPinchSession('hand-1', { x: 300, y: 100 }, [string], 1000, 500);
    const moved = updateEditedString(session, { x: 350, y: 150 }, 1000, 500);
    const pixels = stringPixels(moved, 1000, 500);
    expect(pixels).toEqual({ a: { x: 150, y: 150 }, b: { x: 550, y: 150 } });
    expect(moved.note).toBe(string.note);
    expect(restoreEditedString(session)).toEqual(string);
  });

  it('resizes without jumping and clamps to the minimum length', () => {
    const session = beginPinchSession('hand-1', { x: 100, y: 100 }, [string], 1000, 500);
    const noJump = updateEditedString(session, { x: 100, y: 100 }, 1000, 500);
    expect(stringPixels(noJump, 1000, 500).a).toEqual({ x: 100, y: 100 });

    const resized = updateEditedString(session, { x: 490, y: 100 }, 1000, 500);
    const pixels = stringPixels(resized, 1000, 500);
    expect(Math.hypot(pixels.b.x - pixels.a.x, pixels.b.y - pixels.a.y)).toBeCloseTo(80);
  });
});
