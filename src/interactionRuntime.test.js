import { describe, expect, it } from 'vitest';
import { createInteractionRuntime } from './interactionRuntime.js';

function hand(originX, pinchRatio, indexY = 200) {
  const landmarks = Array.from({ length: 21 }, () => ({ x: originX, y: 0, z: 0 }));
  landmarks[0] = { x: originX, y: 0, z: 0 };
  landmarks[9] = { x: originX, y: 100, z: 0 };
  landmarks[4] = { x: originX + pinchRatio * 100, y: 200, z: 0 };
  landmarks[8] = { x: originX, y: indexY, z: 0 };
  for (const [pip, tip] of [[6, 8], [10, 12], [14, 16], [18, 20]]) {
    landmarks[pip] = { x: originX, y: 120, z: 0 };
    if (tip !== 8) landmarks[tip] = { x: originX, y: 200, z: 0 };
  }
  return landmarks;
}

describe('interaction runtime', () => {
  it('places one string only after both stable pinches release', () => {
    const counts = [];
    const runtime = createInteractionRuntime({ onStringCount: count => counts.push(count) });
    for (const timeMs of [0, 16, 32]) {
      runtime.processHands([
        { id: 'hand-1', landmarks: hand(100, 0.1) },
        { id: 'hand-2', landmarks: hand(700, 0.1) },
      ], timeMs, 1000, 600);
    }
    for (const timeMs of [48, 64, 80]) {
      runtime.processHands([
        { id: 'hand-1', landmarks: hand(100, 0.5) },
        { id: 'hand-2', landmarks: hand(700, 0.5) },
      ], timeMs, 1000, 600);
    }

    expect(runtime.getCount()).toBe(1);
    expect(runtime.getStrings()[0].a.x).toBeLessThan(0.2);
    expect(runtime.getStrings()[0].b.x).toBeGreaterThan(0.6);
    expect(counts.at(-1)).toBe(1);
  });

  it('plays only a fast open-finger crossing and applies the string cooldown', () => {
    const played = [];
    const runtime = createInteractionRuntime({ onPlay: note => played.push(note) });
    for (const timeMs of [0, 16, 32]) {
      runtime.processHands([
        { id: 'hand-1', landmarks: hand(100, 0.1) },
        { id: 'hand-2', landmarks: hand(700, 0.1) },
      ], timeMs, 1000, 600);
    }
    for (const timeMs of [48, 64, 80]) {
      runtime.processHands([
        { id: 'hand-1', landmarks: hand(100, 0.5) },
        { id: 'hand-2', landmarks: hand(700, 0.5) },
      ], timeMs, 1000, 600);
    }

    runtime.processHands([{ id: 'hand-1', landmarks: hand(300, 0.8, 150) }], 96, 1000, 600);
    runtime.processHands([{ id: 'hand-1', landmarks: hand(300, 0.8, 250) }], 112, 1000, 600);
    runtime.processHands([{ id: 'hand-1', landmarks: hand(300, 0.8, 150) }], 128, 1000, 600);

    expect(played).toHaveLength(1);
    expect(played[0]).toMatch(/^[A-G][34]$/);
    runtime.clearAll();
    expect(runtime.getStrings()).toHaveLength(0);
  });
});
